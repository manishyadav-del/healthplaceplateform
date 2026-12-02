import prisma from '@/lib/db';
import { cosineSimilarity, generateLocalEmbedding, tokenize } from './embeddings.js';

const CACHE_TTL_MS = 60 * 1000;
let cachedPublishedChunks = null;
let cacheTimestamp = 0;

const PLATFORM_FAQS = [
  {
    documentId: 'faq-health-tracking',
    title: 'How to Track Symptoms, Measurements, Nutrition, Hydration, and Sleep',
    slug: 'faq-health-tracking',
    category: 'General Health Education',
    source: 'Personal Health Platform Guide',
    content:
      'You can privately log daily health measurements (blood pressure, heart rate, blood glucose, weight), nutrition macros, water intake, sleep duration and quality, symptoms, medications, and clinician appointments in My Health Journey. All personal records are private by default.',
    moduleLink: '/dashboard/health-journey',
  },
  {
    documentId: 'faq-ai-privacy',
    title: 'AI Health Assistant Privacy & Consent Policy',
    slug: 'faq-ai-privacy',
    category: 'Frequently Asked Questions',
    source: 'Platform Privacy Architecture',
    content:
      'Personal health record access for the AI Health Assistant is disabled by default. You can selectively authorize specific categories (such as measurements, sleep, or nutrition) per conversation and revoke consent at any time. The assistant never provides medical diagnoses or prescription changes.',
    moduleLink: '/dashboard/ai-health-assistant',
  },
];

export function invalidateKnowledgeCache() {
  cachedPublishedChunks = null;
  cacheTimestamp = 0;
}

/**
 * Indexes ONLY PUBLISHED HealthArticle records + approved platform FAQs into AiKnowledgeChunk.
 * Draft, archived, or unapproved articles are strictly excluded.
 */
export async function syncKnowledgeBase() {
  const articles = await prisma.healthArticle.findMany({
    where: { publicationStatus: 'PUBLISHED' },
    include: { category: true },
  });

  const indexedIds = [];

  for (const article of articles) {
    const combinedText = `${article.title}. ${article.excerpt}. ${article.content}`;
    const embedding = generateLocalEmbedding(combinedText);
    const tokenCount = tokenize(combinedText).length;
    const docId = `article:${article.id}`;

    const chunk = await prisma.aiKnowledgeChunk.upsert({
      where: {
        documentId_version: { documentId: docId, version: 1 },
      },
      update: {
        articleId: article.id,
        title: article.title,
        slug: `/health/${article.slug}`,
        category: article.category?.name || 'General Health',
        content: `${article.excerpt}\n\n${article.content}`.slice(0, 6000),
        source: article.reviewerName
          ? `Clinically Reviewed by ${article.reviewerName}`
          : 'Personal Health Platform Editorial',
        publicationStatus: 'PUBLISHED',
        reviewDate: article.lastReviewedAt || article.updatedAt,
        embeddingJson: JSON.stringify(embedding),
        embeddingModel: 'local-hashed-bow-v1',
        tokenCount,
      },
      create: {
        articleId: article.id,
        documentId: docId,
        title: article.title,
        slug: `/health/${article.slug}`,
        category: article.category?.name || 'General Health',
        content: `${article.excerpt}\n\n${article.content}`.slice(0, 6000),
        source: article.reviewerName
          ? `Clinically Reviewed by ${article.reviewerName}`
          : 'Personal Health Platform Editorial',
        publicationStatus: 'PUBLISHED',
        reviewDate: article.lastReviewedAt || article.updatedAt,
        version: 1,
        embeddingJson: JSON.stringify(embedding),
        embeddingModel: 'local-hashed-bow-v1',
        tokenCount,
      },
    });
    indexedIds.push(chunk.id);
  }

  for (const faq of PLATFORM_FAQS) {
    const combinedText = `${faq.title}. ${faq.content}`;
    const embedding = generateLocalEmbedding(combinedText);
    const tokenCount = tokenize(combinedText).length;

    const chunk = await prisma.aiKnowledgeChunk.upsert({
      where: {
        documentId_version: { documentId: faq.documentId, version: 1 },
      },
      update: {
        title: faq.title,
        slug: faq.moduleLink,
        category: faq.category,
        content: faq.content,
        source: faq.source,
        publicationStatus: 'PUBLISHED',
        reviewDate: new Date('2026-01-01T00:00:00Z'),
        embeddingJson: JSON.stringify(embedding),
        embeddingModel: 'local-hashed-bow-v1',
        tokenCount,
      },
      create: {
        documentId: faq.documentId,
        title: faq.title,
        slug: faq.moduleLink,
        category: faq.category,
        content: faq.content,
        source: faq.source,
        publicationStatus: 'PUBLISHED',
        reviewDate: new Date('2026-01-01T00:00:00Z'),
        version: 1,
        embeddingJson: JSON.stringify(embedding),
        embeddingModel: 'local-hashed-bow-v1',
        tokenCount,
      },
    });
    indexedIds.push(chunk.id);
  }

  // Remove any stale chunks whose underlying article is no longer PUBLISHED
  const publishedArticleIds = articles.map((a) => a.id);
  await prisma.aiKnowledgeChunk.deleteMany({
    where: {
      articleId: { not: null, notIn: publishedArticleIds },
    },
  });

  invalidateKnowledgeCache();
  return { indexedCount: indexedIds.length };
}

async function getPublishedChunks() {
  const now = Date.now();
  if (cachedPublishedChunks && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedPublishedChunks;
  }

  let chunks = await prisma.aiKnowledgeChunk.findMany({
    where: {
      publicationStatus: 'PUBLISHED',
      OR: [{ articleId: null }, { article: { publicationStatus: 'PUBLISHED' } }],
    },
  });

  if (chunks.length === 0) {
    await syncKnowledgeBase();
    chunks = await prisma.aiKnowledgeChunk.findMany({
      where: {
        publicationStatus: 'PUBLISHED',
        OR: [{ articleId: null }, { article: { publicationStatus: 'PUBLISHED' } }],
      },
    });
  }

  cachedPublishedChunks = chunks.map((c) => {
    let embedding = [];
    try {
      embedding = JSON.parse(c.embeddingJson);
    } catch {
      embedding = [];
    }
    return { ...c, embedding };
  });
  cacheTimestamp = now;
  return cachedPublishedChunks;
}

/**
 * Retrieves and ranks approved PUBLISHED knowledge chunks for a user query.
 */
export async function retrieveKnowledge(query, { topK = 4, minScore = 0.22 } = {}) {
  const chunks = await getPublishedChunks();
  const queryVec = generateLocalEmbedding(query);
  const queryTokens = tokenize(query);

  const scored = chunks.map((chunk) => {
    const vectorScore = cosineSimilarity(queryVec, chunk.embedding);
    const haystack = `${chunk.title} ${chunk.category} ${chunk.content}`.toLowerCase();
    const titleLower = chunk.title.toLowerCase();

    let keywordMatches = 0;
    let titleMatches = 0;
    for (const tok of queryTokens) {
      if (haystack.includes(tok)) keywordMatches += 1;
      if (titleLower.includes(tok)) titleMatches += 1;
    }

    const keywordScore = queryTokens.length > 0 ? keywordMatches / queryTokens.length : 0;
    const titleBoost = queryTokens.length > 0 ? (titleMatches / queryTokens.length) * 0.25 : 0;
    const finalScore = Number((vectorScore * 0.55 + keywordScore * 0.35 + titleBoost).toFixed(4));

    return {
      documentId: chunk.documentId,
      title: chunk.title,
      slug: chunk.slug,
      category: chunk.category,
      source: chunk.source,
      reviewDate: chunk.reviewDate,
      content: chunk.content,
      score: finalScore,
    };
  });

  return scored
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

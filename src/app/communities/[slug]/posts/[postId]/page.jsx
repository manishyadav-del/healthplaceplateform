'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Heart,
  MessageSquare,
  Bookmark,
  Flag,
  ArrowLeft,
  Share2,
  ThumbsUp,
  HandHeart,
  Lightbulb,
  CornerDownRight,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ReportModal } from '@/components/community/ReportModal';
import { formatDate } from '@/lib/utils';

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;
  const postId = params?.postId;

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentContent, setCommentContent] = useState('');
  const [commentAnonymous, setCommentAnonymous] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState({ type: 'POST', id: null });

  const loadPost = async () => {
    if (!postId) return;
    try {
      const res = await fetch(`/api/posts/${postId}`);
      if (!res.ok) {
        router.push(`/communities/${slug}`);
        return;
      }
      const data = await res.json();
      setPost(data.post);
    } catch (err) {
      console.error('Error loading post:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPost();
  }, [postId]);

  const handleReact = async (type) => {
    try {
      const res = await fetch(`/api/posts/${postId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        loadPost();
      }
    } catch (err) {
      console.error('Reaction error:', err);
    }
  };

  const handleBookmark = async () => {
    try {
      const res = await fetch(`/api/posts/${postId}/bookmark`, { method: 'POST' });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        loadPost();
      }
    } catch (err) {
      console.error('Bookmark error:', err);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentContent.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          content: commentContent.trim(),
          parentId: replyingTo,
          isAnonymous: commentAnonymous,
        }),
      });

      if (res.status === 401) {
        router.push('/login');
        return;
      }

      if (res.ok) {
        setCommentContent('');
        setReplyingTo(null);
        setCommentAnonymous(false);
        loadPost();
      }
    } catch (err) {
      console.error('Comment error:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner text="Loading discussion..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Back link */}
          <Link
            href={`/communities/${slug}`}
            className="inline-flex items-center gap-1.5 text-xs text-teal-600 hover:text-teal-700 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {post.community?.name || 'Community'}
          </Link>

          {/* Post Container */}
          <Card className="p-6 md:p-8">
            {/* Author info */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <Avatar src={post.author?.avatar} name={post.author?.name} size="md" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{post.author?.name}</span>
                    {post.isAnonymous && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        Anonymous
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    Posted on {formatDate(post.createdAt)} in {post.community?.name}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setReportTarget({ type: 'POST', id: post.id });
                  setReportModalOpen(true);
                }}
                className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-slate-50 transition text-xs flex items-center gap-1"
                title="Report Post"
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Report</span>
              </button>
            </div>

            {/* Post Title & Content */}
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight mb-4">
              {post.title}
            </h1>

            <div className="text-slate-700 text-sm md:text-base leading-relaxed whitespace-pre-line mb-8">
              {post.content}
            </div>

            {/* Reactions & Actions Toolbar */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant={post.userReaction === 'LIKE' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => handleReact('LIKE')}
                  className="gap-1.5 text-xs"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Helpful
                </Button>

                <Button
                  variant={post.userReaction === 'SUPPORT' ? 'care' : 'outline'}
                  size="sm"
                  onClick={() => handleReact('SUPPORT')}
                  className="gap-1.5 text-xs"
                >
                  <HandHeart className="w-3.5 h-3.5" />
                  Support
                </Button>

                <Button
                  variant={post.userReaction === 'CARE' ? 'danger' : 'outline'}
                  size="sm"
                  onClick={() => handleReact('CARE')}
                  className="gap-1.5 text-xs"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Care
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={post.isBookmarked ? 'primary' : 'outline'}
                  size="sm"
                  onClick={handleBookmark}
                  className="gap-1.5 text-xs"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${post.isBookmarked ? 'fill-current' : ''}`} />
                  {post.isBookmarked ? 'Saved' : 'Save'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Comments Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Responses ({post.comments?.length || 0})
            </h3>

            {/* Post a Comment Form */}
            <Card className="p-5">
              <form onSubmit={handleCommentSubmit} className="space-y-3">
                {replyingTo && (
                  <div className="flex items-center justify-between bg-slate-100 px-3 py-1.5 rounded text-xs text-slate-600">
                    <span>Replying to comment</span>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      className="text-rose-600 font-semibold"
                    >
                      Cancel reply
                    </button>
                  </div>
                )}

                <textarea
                  required
                  rows={3}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  placeholder="Share your perspective, encouragement, or relevant personal experience..."
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={commentAnonymous}
                      onChange={(e) => setCommentAnonymous(e.target.checked)}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    <span>Post comment anonymously</span>
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={submittingComment}
                    className="gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Publish Comment
                  </Button>
                </div>
              </form>
            </Card>

            {/* Comments List */}
            <div className="space-y-3">
              {post.comments?.map((comment) => (
                <div key={comment.id} className="p-4 rounded-xl bg-white border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Avatar
                        src={comment.author?.avatar}
                        name={comment.author?.name}
                        size="sm"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-900">
                          {comment.author?.name}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {formatDate(comment.createdAt)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setReportTarget({ type: 'COMMENT', id: comment.id });
                        setReportModalOpen(true);
                      }}
                      className="text-slate-400 hover:text-rose-600 text-[11px]"
                    >
                      Report
                    </button>
                  </div>

                  <p className="text-xs md:text-sm text-slate-700 leading-relaxed mb-3">
                    {comment.content}
                  </p>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <button
                      onClick={() => setReplyingTo(comment.id)}
                      className="hover:text-teal-600 font-medium flex items-center gap-1 text-[11px]"
                    >
                      <CornerDownRight className="w-3 h-3" />
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType={reportTarget.type}
        targetId={reportTarget.id}
      />

      <Footer />
    </div>
  );
}

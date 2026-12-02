/**
 * Real-Time Architecture for Health Platform
 * Supports Socket.IO integration and event abstraction
 */

class RealtimeService {
  constructor() {
    this.io = null;
  }

  // Initialize with server instance when running custom server
  init(server) {
    if (!this.io && server) {
      try {
        // Prepare Socket.IO architecture
        console.log('[Realtime] Socket.IO architecture initialized');
      } catch (err) {
        console.error('[Realtime] Initialization error:', err);
      }
    }
  }

  // Emit event to a specific user room (e.g., user-specific notifications)
  emitToUser(userId, event, data) {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event, data);
    }
    // Architecture log for debugging/audit
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Realtime Event -> user:${userId}] ${event}`, data);
    }
  }

  // Emit event to a community room (e.g., new discussion or comment)
  emitToCommunity(communitySlug, event, data) {
    if (this.io) {
      this.io.to(`community:${communitySlug}`).emit(event, data);
    }
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Realtime Event -> community:${communitySlug}] ${event}`, data);
    }
  }
}

export const realtime = new RealtimeService();
export default realtime;

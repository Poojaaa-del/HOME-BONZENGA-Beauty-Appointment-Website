import { Server, Socket } from "socket.io";
import { auth } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import type { Booking } from "@prisma/client";


// --- Interfaces for payloads ---
interface BookingUpdate {
  status: string;
  scheduledDate?: string;
  scheduledTime?: string;
  [key: string]: unknown;
}

interface PaymentUpdate {
  bookingId: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "REFUNDED";
  amount: number;
}

interface Notification {
  title: string;
  message: string;
  type?: "info" | "warning" | "success" | "error";
}

interface VendorUpdate {
  vendorId: string;
  status: string;
  [key: string]: unknown;
}

interface Announcement {
  title: string;
  message: string;
}

// --- Authenticated socket extension ---
interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export function setupSocketHandlers(io: Server) {
  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const payload = auth.verifyToken(token);

      if (payload.type !== "access") {
        return next(new Error("Invalid token type"));
      }

      // Verify user exists and is active
      const user = await prisma.user.findFirst({
        where: {
          id: payload.userId,
          status: "ACTIVE",
        },
      });

      if (!user) {
        return next(new Error("User not found or inactive"));
      }

      socket.userId = user.id;
      socket.userRole = user.role;

      next();
    } catch (error) {
      logger.error("Socket authentication error:", error);
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    logger.info(`User connected: ${socket.userId} (${socket.userRole})`);

    // Join user-specific room
    socket.join(`user:${socket.userId}`);

    // Join role-specific room
    socket.join(`role:${socket.userRole}`);

    // If vendor, join vendor-specific room
    if (socket.userRole === "VENDOR") {
      prisma.vendor
        .findUnique({
          where: { userId: socket.userId },
        })
        .then((vendor) => {
          if (vendor) {
            socket.join(`vendor:${vendor.id}`);
          }
        });
    }

    // Handle booking-related events
    socket.on("join_booking", (bookingId: string) => {
      prisma.booking
        .findFirst({
          where: {
            id: bookingId,
            OR: [
              { customerId: socket.userId },
              { vendor: { userId: socket.userId } },
            ],
          },
        })
        .then((booking: Booking | null) => {
          if (booking) {
            socket.join(`booking:${bookingId}`);
            logger.info(
              `User ${socket.userId} joined booking room: ${bookingId}`
            );
          }
        });
    });

    socket.on("leave_booking", (bookingId: string) => {
      socket.leave(`booking:${bookingId}`);
      logger.info(`User ${socket.userId} left booking room: ${bookingId}`);
    });

    // Handle vendor availability updates
    socket.on(
      "vendor_availability_update",
      async (data: { date: string; slots: unknown[] }) => {
        if (socket.userRole !== "VENDOR") return;

        try {
          const vendor = await prisma.vendor.findUnique({
            where: { userId: socket.userId },
          });

          if (vendor) {
            // Broadcast to customers in the area (you could implement geo-based rooms)
            socket.broadcast.emit("vendor_availability_changed", {
              vendorId: vendor.id,
              date: data.date,
              slots: data.slots,
            });
          }
        } catch (error) {
          logger.error("Error handling vendor availability update:", error);
        }
      }
    );

    // Handle typing indicators for chat (if implemented)
    socket.on("typing_start", (bookingId: string) => {
      socket.to(`booking:${bookingId}`).emit("user_typing", {
        userId: socket.userId,
        typing: true,
      });
    });

    socket.on("typing_stop", (bookingId: string) => {
      socket.to(`booking:${bookingId}`).emit("user_typing", {
        userId: socket.userId,
        typing: false,
      });
    });

    socket.on("disconnect", () => {
      logger.info(`User disconnected: ${socket.userId}`);
    });
  });

  return io;
}

// --- SocketService for emitting events globally ---
export class SocketService {
  constructor(private io: Server) {}

  // Emit booking status updates
  emitBookingUpdate(bookingId: string, data: BookingUpdate) {
    this.io.to(`booking:${bookingId}`).emit("booking_updated", {
      bookingId,
      ...data,
    });
  }

  // Emit payment status updates
  emitPaymentUpdate(userId: string, data: PaymentUpdate) {
    this.io.to(`user:${userId}`).emit("payment_updated", data);
  }

  // Emit notifications to specific users
  emitNotification(userId: string, notification: Notification) {
    this.io.to(`user:${userId}`).emit("notification", notification);
  }

  // Emit notifications to all users of a specific role
  emitRoleNotification(role: string, notification: Notification) {
    this.io.to(`role:${role}`).emit("notification", notification);
  }

  // Emit vendor-specific updates
  emitVendorUpdate(vendorId: string, data: VendorUpdate) {
    this.io.to(`vendor:${vendorId}`).emit("vendor_updated", data);
  }

  // Broadcast system-wide announcements
  broadcastAnnouncement(announcement: Announcement) {
    this.io.emit("announcement", announcement);
  }
}

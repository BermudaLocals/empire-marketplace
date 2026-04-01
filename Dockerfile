# Build Stage
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application code
COPY . .

# Production Stage
FROM node:20-alpine

# Security: Create non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Set working directory
WORKDIR /app

# Copy from builder stage
COPY --from=builder /app ./
COPY --from=builder /app/node_modules ./node_modules

# Expose port
EXPOSE 3000

# Environment variables
ENV NODE_ENV=production     PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s   CMD node -e 'require("./server/index.js").healthCheck()' || exit 1

# Start command
CMD ["node", "server/index.js"]

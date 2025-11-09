# syntax = docker/dockerfile:1

# ==========================
# 1️⃣ Base image
# ==========================
ARG NODE_VERSION=22.18.0
FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="Node.js"

WORKDIR /app
ENV NODE_ENV=production

# ==========================
# 2️⃣ Build stage
# ==========================
FROM base AS build

# Install tools required for building native modules
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential node-gyp pkg-config python-is-python3 && \
    rm -rf /var/lib/apt/lists/*

# Copy dependency files and install dependencies (include dev)
COPY package*.json ./
RUN npm ci --include=dev

# ✅ Add execute permission to tsc binary (fix Permission denied)
RUN chmod +x node_modules/.bin/tsc

# ✅ Ensure TypeScript is available globally (safety layer)
RUN npm install -g typescript

# Copy source code
COPY . .

# Build TypeScript code
RUN npx tsc -p .

# Remove development dependencies to reduce image size
RUN npm prune --omit=dev

# ==========================
# 3️⃣ Final runtime image
# ==========================
FROM base

# Copy package files
COPY --from=build /app/package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev && npm cache clean --force

# Copy built application
COPY --from=build /app/dist ./dist

# Copy any other necessary files (like Firebase service account if needed)
# COPY --from=build /app/config ./config

# Expose port (default 5175, can be overridden by env)
EXPOSE 5175

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 5175) + '/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Default start command
CMD ["npm", "run", "start"]

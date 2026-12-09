# Use official Node.js 20 LTS Alpine image for small size and security
FROM node:20-alpine

# Set working directory inside the container
WORKDIR /usr/src/app

# Copy package dependency manifests
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Ensure config directory exists
RUN mkdir -p config

# Default environment configuration
ENV NODE_ENV=production
ENV PORT=3000

# Expose backend port
EXPOSE 3000

# Use non-root node user for production security
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/health || exit 1

# Start application
CMD ["npm", "start"]

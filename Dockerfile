FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package manifests first for optimal Docker layer caching
COPY package*.json ./

# Install production dependencies
RUN npm install --omit=dev

# Copy application source code
COPY . .

# Ensure data directory exists
RUN mkdir -p src/data

# Set environment
ENV NODE_ENV=production

# Start the bot
CMD ["node", "index.js"]

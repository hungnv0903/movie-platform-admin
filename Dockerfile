# Stage 1: Build the Vite application
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies using lockfile for reproducible builds
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source
COPY . .

# Build-time Vite environment variables
ARG VITE_API_URL=http://localhost:3000
ARG VITE_FRONTEND_URL=http://localhost:3005
ARG VITE_APP_NAME="TechFilm Admin"
ARG VITE_APP_VERSION=1.2.0

ENV VITE_API_URL=$VITE_API_URL \
    VITE_FRONTEND_URL=$VITE_FRONTEND_URL \
    VITE_APP_NAME=$VITE_APP_NAME \
    VITE_APP_VERSION=$VITE_APP_VERSION

RUN npm run build

# Stage 2: Serve static bundle with Nginx
FROM nginx:alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]

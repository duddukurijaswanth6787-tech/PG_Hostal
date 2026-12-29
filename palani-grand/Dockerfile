FROM node:20-alpine

WORKDIR /app

# Install OpenSSL required by Prisma on Alpine
RUN apk add --no-cache openssl

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci

# Copy source and prisma schema
COPY . .

# Generate Prisma Client and Build
RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production
ENV PORT=4321

EXPOSE 4321

CMD ["npm", "start"]

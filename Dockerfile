FROM node:22-alpine
WORKDIR /app/back-end
COPY back-end/package*.json ./
RUN npm ci --omit=dev
WORKDIR /app
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "back-end/server.js"]

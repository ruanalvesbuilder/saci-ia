FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/ferramentas-br/package.json packages/ferramentas-br/
COPY apps/server/package.json apps/server/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/ferramentas-br/package.json ./packages/ferramentas-br/package.json
COPY --from=build /app/packages/ferramentas-br/dist ./packages/ferramentas-br/dist
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/apps/server/public ./apps/server/public
ENV SACI_DADOS=/app/dados
RUN mkdir -p /app/dados && chown node:node /app/dados
USER node
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "apps/server/dist/index.js"]

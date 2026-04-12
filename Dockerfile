# syntax=docker/dockerfile:1.7
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev

FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM deps AS build-db
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
COPY data ./data
COPY tests/fixtures ./tests/fixtures
COPY sources.json ./
# Seed raw data from fixtures (same as CI) then build the database
RUN mkdir -p data/raw \
 && cp tests/fixtures/eurlex-reach-abbrev.xml data/raw/REACH.xml \
 && cp tests/fixtures/eurlex-clp-abbrev.xml data/raw/CLP.xml \
 && cp tests/fixtures/eurlex-pops-abbrev.xml data/raw/POPs.xml \
 && cp tests/fixtures/eurlex-rohs-abbrev.xml data/raw/RoHS.xml \
 && cp tests/fixtures/eurlex-elv-abbrev.xml data/raw/ELV.xml \
 && cp tests/fixtures/ecfr-tsca-abbrev.json data/raw/TSCA.json \
 && cp tests/fixtures/ecfr-40cfr180-abbrev.json data/raw/40_CFR_180.json \
 && cp tests/fixtures/uk-legislation-abbrev.xml data/raw/UK_REACH.xml \
 && cp tests/fixtures/k-reach-abbrev.html data/raw/K_REACH.html \
 && cp tests/fixtures/unece-ghs-abbrev.txt data/raw/UNECE_GHS.txt \
 && cp tests/fixtures/echa-svhc-abbrev.json data/raw/echa-svhc.json \
 && cp tests/fixtures/echa-annex-xvii-abbrev.json data/raw/echa-annex-xvii.json \
 && cp tests/fixtures/echa-annex-xiv-abbrev.json data/raw/echa-annex-xiv.json \
 && cp tests/fixtures/epa-ppls-abbrev.json data/raw/epa-ppls.json \
 && cp tests/fixtures/codex-mrl-abbrev.xml data/raw/codex-mrls.xml \
 && npx tsx scripts/build-db.ts

FROM node:22-alpine AS runtime-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
RUN addgroup -S mcp && adduser -S -G mcp mcp \
 && apk add --no-cache tini
WORKDIR /app
COPY --from=runtime-deps --chown=mcp:mcp /app/node_modules ./node_modules
COPY --from=build --chown=mcp:mcp /app/dist ./dist
COPY --from=build-db --chown=mcp:mcp /app/data/regulations.db ./data/regulations.db
COPY --chown=mcp:mcp data/guides ./data/guides
COPY --chown=mcp:mcp data/guides-schema.json ./data/guides-schema.json
COPY --chown=mcp:mcp data/coverage.json ./data/coverage.json
COPY --chown=mcp:mcp data/commodities-seed.json ./data/commodities-seed.json
COPY --chown=mcp:mcp data/evidence-requirements-seed.json ./data/evidence-requirements-seed.json
COPY --chown=mcp:mcp sources.json ./sources.json
COPY --chown=mcp:mcp package.json ./package.json
USER mcp
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/server.js"]

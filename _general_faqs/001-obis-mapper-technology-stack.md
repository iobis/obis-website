---
question: "What technology stack does the OBIS mapper use?"
category: "Technical infrastructure"
tags: [mapper, technology, elasticsearch, architecture, open-source]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [002]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Which core components does the OBIS mapper use, for example PostgreSQL, PostGIS, GeoServer, OpenLayers or Mapbox?"
  - "Does PostgreSQL still serve as the central database for spatial data in OBIS?"
  - "Which additional services, such as caching, tile servers or Elasticsearch, are used in production?"
related: []
pinned: false
changelog: []
---

The [OBIS mapper](https://mapper.obis.org) is built from a small number of components, summarised below.

**Backend.** The backend consists of [Elasticsearch](https://www.elastic.co/elasticsearch) and a custom [Node.js](https://nodejs.org) tile server. [PostgreSQL](https://www.postgresql.org) is still used for metadata, but it is no longer used for spatial data.

**Frontend.** The mapper frontend uses [Vue](https://vuejs.org) and [Leaflet](https://leafletjs.com). Other OBIS applications, such as the data portal, use [React](https://react.dev) and [Mapbox](https://www.mapbox.com).

**Serving and caching.** [nginx](https://nginx.org) is used as a reverse proxy with caching.

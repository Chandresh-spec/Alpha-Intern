# Architecture Overview

Alpha Intern V1 uses a **modular monolith** architecture built with Django 5.2 + Django REST Framework, Next.js App Router, PostgreSQL 16, three role-isolated Redis instances, Celery workers, and Nginx as the single public entry point.

## High-Level System Architecture

```mermaid
flowchart LR
    Browser["Client Browser"] --> Nginx["Nginx Reverse Proxy (:80 / :443)"]
    Nginx -->|"/"| NextJS["Next.js App Router (:3000)"]
    Nginx -->|"/api/v1/"| Django["Django REST Framework (:8000)"]
    Nginx -->|"/django-admin/"| Django
    NextJS -->|"SSR / Internal"| Django

    Django --> PG[("PostgreSQL 16 (Authoritative Store)")]
    Django --> RCache[("Redis Cache (allkeys-lru)")]
    Django --> RSec[("Redis Security (noeviction + AOF)")]
    Django --> RBroker[("Redis Broker (noeviction + AOF)")]

    RBroker --> Worker["Celery Workers"]
    Beat["Celery Beat"] --> RBroker
    Worker --> PG
    Worker --> RSec
```

## Docker Network Segmentation

```mermaid
flowchart TB
    subgraph alpha_public
        NginxPub["Nginx (:80, :443)"]
    end
    subgraph alpha_app
        NginxApp["Nginx"]
        Frontend["Next.js Frontend"]
        Backend["Django Backend (Stateless Replicas)"]
    end
    subgraph alpha_data["alpha_data (Internal Only)"]
        BackendData["Django Backend"]
        Celery["Celery Worker & Beat"]
        PG[("PostgreSQL 16")]
        RC[("redis_cache")]
        RS[("redis_security")]
        RB[("redis_broker")]
    end
```

- Only `nginx` exposes host ports (`80`, `443`).
- `postgres`, `redis_cache`, `redis_security`, `redis_broker`, `backend`, `frontend`, `celery_worker`, and `celery_beat` are never directly exposed to the public internet.
- Domain modules (`accounts`, `authentication`, `audit`, `learning`, `progress`, `roadmaps`, `dashboard`, `payments`, `common`) separate thin HTTP views/serializers from transactional service functions (`services.py`) and optimized read selectors (`selectors.py`).

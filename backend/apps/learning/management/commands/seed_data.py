"""Idempotent seed command for Alpha Intern V1 subjects, topics, sheets, resources, roadmaps, and optional dev users."""

import os

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.accounts.services import (
    ensure_role_groups_and_permissions,
    sync_user_related_profiles,
    sync_user_role_group,
)
from apps.common.cache import invalidate_learning_catalog_caches
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic
from apps.roadmaps.models import Roadmap, RoadmapStep


class Command(BaseCommand):
    help = "Idempotently seed Alpha Intern subjects, topics, sheets, resources, roadmaps, and dev users."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()

        ensure_role_groups_and_permissions()

        subjects_spec = [
            {
                "title": "Data Structures and Algorithms",
                "slug": "dsa",
                "icon": "code-2",
                "description": "Master arrays, trees, graphs, dynamic programming, and algorithmic problem solving for coding interviews.",
                "display_order": 1,
            },
            {
                "title": "Object-Oriented Programming",
                "slug": "oops",
                "icon": "boxes",
                "description": "SOLID principles, polymorphism, inheritance, encapsulation, and low-level class design patterns.",
                "display_order": 2,
            },
            {
                "title": "Computer Networks",
                "slug": "computer-networks",
                "icon": "network",
                "description": "OSI/TCP-IP layers, HTTP/HTTPS, TLS handshakes, DNS, routing, and socket fundamentals.",
                "display_order": 3,
            },
            {
                "title": "Operating Systems",
                "slug": "operating-systems",
                "icon": "cpu",
                "description": "Processes, threads, CPU scheduling, deadlocks, virtual memory, paging, and concurrency.",
                "display_order": 4,
            },
            {
                "title": "Database Management Systems",
                "slug": "dbms",
                "icon": "database",
                "description": "Relational modeling, normalization, ACID transactions, indexing, B+ trees, and SQL query tuning.",
                "display_order": 5,
            },
            {
                "title": "System Design",
                "slug": "system-design",
                "icon": "layers",
                "description": "Scalable distributed systems, caching, load balancing, sharding, queues, and real-world architecture.",
                "display_order": 6,
            },
        ]

        subjects: dict[str, Subject] = {}
        for item in subjects_spec:
            subj, _ = Subject.objects.update_or_create(
                slug=item["slug"],
                defaults={
                    "title": item["title"],
                    "icon": item["icon"],
                    "description": item["description"],
                    "display_order": item["display_order"],
                    "status": PublicationStatus.PUBLISHED,
                    "published_at": now,
                },
            )
            subjects[item["slug"]] = subj

        # Seed Topics, Subtopics, Learning Sheets, and Resources
        dsa = subjects["dsa"]
        dsa_topics_spec = [
            (
                "arrays",
                "Arrays",
                "Core linear arrays, prefix sums, sliding window, and two-pointer patterns.",
                1,
                [
                    (
                        "Introduction to Arrays",
                        "https://cp-algorithms.com/",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                        12,
                    ),
                    (
                        "Array Operations (Traversal, Insert, Delete)",
                        "https://www.youtube.com/watch?v=On03HWe2tZM",
                        Resource.ResourceType.VIDEO,
                        Resource.Difficulty.NA,
                        18,
                    ),
                    (
                        "Two Sum II - Input Array Is Sorted",
                        "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        25,
                    ),
                    (
                        "Maximum Subarray (Kadane's Algorithm)",
                        "https://leetcode.com/problems/maximum-subarray/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        20,
                    ),
                    (
                        "Sliding Window & Prefix Sum Notes",
                        "https://neetcode.io/roadmap",
                        Resource.ResourceType.NOTES,
                        Resource.Difficulty.NA,
                        15,
                    ),
                ],
            ),
            (
                "strings",
                "Strings",
                "String manipulation, anagrams, palindrome checks, and pattern matching.",
                2,
                [
                    (
                        "Valid Palindrome",
                        "https://leetcode.com/problems/valid-palindrome/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.EASY,
                        15,
                    ),
                    (
                        "Longest Substring Without Repeating Characters",
                        "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        25,
                    ),
                    (
                        "String Matching Walkthrough",
                        "https://www.youtube.com/watch?v=JoF0Z7nVSrA",
                        Resource.ResourceType.VIDEO,
                        Resource.Difficulty.NA,
                        16,
                    ),
                    (
                        "Strings Cheat Sheet",
                        "https://cp-algorithms.com/string/string-hashing.html",
                        Resource.ResourceType.NOTES,
                        Resource.Difficulty.NA,
                        10,
                    ),
                ],
            ),
            (
                "linked-list",
                "Linked List",
                "Singly/doubly linked lists, fast & slow pointers, and in-place reversal.",
                3,
                [
                    (
                        "Reverse Linked List",
                        "https://leetcode.com/problems/reverse-linked-list/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.EASY,
                        15,
                    ),
                    (
                        "Linked List Cycle Detection",
                        "https://leetcode.com/problems/linked-list-cycle/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.EASY,
                        15,
                    ),
                    (
                        "Linked List Pointer Patterns",
                        "https://www.youtube.com/watch?v=G0_I-ZF0S38",
                        Resource.ResourceType.VIDEO,
                        Resource.Difficulty.NA,
                        14,
                    ),
                ],
            ),
            (
                "stack-and-queue",
                "Stack & Queue",
                "Monotonic stacks, valid parentheses, and sliding window queues.",
                4,
                [
                    (
                        "Valid Parentheses",
                        "https://leetcode.com/problems/valid-parentheses/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.EASY,
                        15,
                    ),
                    (
                        "Min Stack",
                        "https://leetcode.com/problems/min-stack/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        20,
                    ),
                ],
            ),
            (
                "recursion-and-backtracking",
                "Recursion & Backtracking",
                "Subsets, permutations, N-Queens, and recursion tree analysis.",
                5,
                [
                    (
                        "Subsets",
                        "https://leetcode.com/problems/subsets/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        20,
                    ),
                    (
                        "Combination Sum",
                        "https://leetcode.com/problems/combination-sum/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        25,
                    ),
                ],
            ),
            (
                "trees-and-graphs",
                "Trees & Graphs",
                "DFS, BFS, shortest paths, topological sort, and binary search trees.",
                6,
                [
                    (
                        "Binary Tree Level Order Traversal",
                        "https://leetcode.com/problems/binary-tree-level-order-traversal/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        20,
                    ),
                    (
                        "Number of Islands",
                        "https://leetcode.com/problems/number-of-islands/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        25,
                    ),
                    (
                        "Course Schedule (Topological Sort)",
                        "https://leetcode.com/problems/course-schedule/",
                        Resource.ResourceType.PROBLEM,
                        Resource.Difficulty.MEDIUM,
                        25,
                    ),
                ],
            ),
        ]

        created_dsa_topics: dict[str, Topic] = {}
        created_dsa_sheets: dict[str, LearningSheet] = {}
        for t_slug, t_title, t_desc, t_order, t_resources in dsa_topics_spec:
            topic, _ = Topic.objects.update_or_create(
                subject=dsa,
                slug=t_slug,
                defaults={
                    "title": t_title,
                    "description": t_desc,
                    "display_order": t_order,
                    "status": PublicationStatus.PUBLISHED,
                },
            )
            created_dsa_topics[t_slug] = topic
            sheet, _ = LearningSheet.objects.update_or_create(
                topic=topic,
                title=f"{t_title} Learning Sheet",
                defaults={
                    "description": f"Curated problems, videos, and notes for {t_title}.",
                    "display_order": 1,
                    "status": PublicationStatus.PUBLISHED,
                },
            )
            created_dsa_sheets[t_slug] = sheet
            for idx, (r_title, r_url, r_type, r_diff, r_dur) in enumerate(t_resources, start=1):
                Resource.objects.update_or_create(
                    learning_sheet=sheet,
                    title=r_title,
                    defaults={
                        "resource_type": r_type,
                        "external_url": r_url,
                        "difficulty": r_diff,
                        "estimated_duration_minutes": r_dur,
                        "display_order": idx,
                        "status": PublicationStatus.PUBLISHED,
                        "is_required": True,
                        "ownership_classification": Resource.OwnershipClassification.EXTERNAL_PUBLIC,
                    },
                )

        arrays_topic = created_dsa_topics["arrays"]
        two_pointers_topic, _ = Topic.objects.update_or_create(
            subject=dsa,
            slug="two-pointers",
            defaults={
                "parent": arrays_topic,
                "title": "Two Pointers",
                "description": "Converging and sliding pointer techniques for O(n) array traversal.",
                "display_order": 7,
                "status": PublicationStatus.PUBLISHED,
            },
        )
        trees_topic = created_dsa_topics["trees-and-graphs"]
        two_pointers_sheet, _ = LearningSheet.objects.update_or_create(
            topic=two_pointers_topic,
            title="Two Pointers Learning Sheet",
            defaults={
                "description": "Structured lesson, video walkthrough, classic interview problems, and revision notes.",
                "display_order": 1,
                "status": PublicationStatus.PUBLISHED,
            },
        )
        Resource.objects.update_or_create(
            learning_sheet=two_pointers_sheet,
            title="Container With Most Water",
            defaults={
                "description": "Greedy shrinking window optimization.",
                "resource_type": Resource.ResourceType.PROBLEM,
                "external_url": "https://leetcode.com/problems/container-with-most-water/",
                "difficulty": Resource.Difficulty.MEDIUM,
                "estimated_duration_minutes": 30,
                "display_order": 1,
                "status": PublicationStatus.PUBLISHED,
                "is_required": True,
                "ownership_classification": Resource.OwnershipClassification.EXTERNAL_PUBLIC,
            },
        )

        # Core CS & System Design seed topics/sheets
        core_topics_spec = [
            (
                subjects["oops"],
                "solid-and-patterns",
                "SOLID Principles & Design Patterns",
                "Core OOPS Foundations",
                [
                    (
                        "Refactoring Guru — Design Patterns",
                        "https://refactoring.guru/design-patterns",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                    ),
                    (
                        "SOLID Principles Explained",
                        "https://www.digitalocean.com/community/conceptual-articles/s-o-l-i-d-the-first-five-principles-of-object-oriented-design",
                        Resource.ResourceType.NOTES,
                        Resource.Difficulty.NA,
                    ),
                ],
            ),
            (
                subjects["computer-networks"],
                "http-tcp-dns",
                "HTTP, TCP/IP & DNS",
                "Networking Fundamentals Sheet",
                [
                    (
                        "MDN — An Overview of HTTP",
                        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                    ),
                    (
                        "Cloudflare — What is DNS?",
                        "https://www.cloudflare.com/learning/dns/what-is-dns/",
                        Resource.ResourceType.NOTES,
                        Resource.Difficulty.NA,
                    ),
                ],
            ),
            (
                subjects["operating-systems"],
                "processes-concurrency",
                "Processes, Threads & Concurrency",
                "OS Concurrency Sheet",
                [
                    (
                        "OSTEP — Operating Systems: Three Easy Pieces",
                        "https://pages.cs.wisc.edu/~remzi/OSTEP/",
                        Resource.ResourceType.PDF,
                        Resource.Difficulty.NA,
                    ),
                    (
                        "Concurrency & Deadlock Concepts",
                        "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf",
                        Resource.ResourceType.PDF,
                        Resource.Difficulty.NA,
                    ),
                ],
            ),
            (
                subjects["dbms"],
                "indexing-transactions",
                "Indexing, ACID & Query Planning",
                "PostgreSQL & DBMS Internals",
                [
                    (
                        "PostgreSQL Documentation — Indexes",
                        "https://www.postgresql.org/docs/16/indexes.html",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                    ),
                    (
                        "PostgreSQL — Transaction Isolation",
                        "https://www.postgresql.org/docs/16/transaction-iso.html",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                    ),
                ],
            ),
            (
                subjects["system-design"],
                "scalability-fundamentals",
                "Caching, Load Balancing & Sharding",
                "System Design Foundations",
                [
                    (
                        "System Design Primer",
                        "https://github.com/donnemartin/system-design-primer",
                        Resource.ResourceType.DOCUMENTATION,
                        Resource.Difficulty.NA,
                    ),
                    (
                        "AWS Architecture Center",
                        "https://aws.amazon.com/architecture/",
                        Resource.ResourceType.NOTES,
                        Resource.Difficulty.NA,
                    ),
                ],
            ),
        ]

        topic_lookup: dict[str, Topic] = {
            "two-pointers": two_pointers_topic,
            "trees-and-graphs": trees_topic,
        }
        for subj, slug, title, sheet_title, res_list in core_topics_spec:
            topic, _ = Topic.objects.update_or_create(
                subject=subj,
                slug=slug,
                defaults={
                    "title": title,
                    "display_order": 1,
                    "status": PublicationStatus.PUBLISHED,
                },
            )
            topic_lookup[slug] = topic
            sheet, _ = LearningSheet.objects.update_or_create(
                topic=topic,
                title=sheet_title,
                defaults={"display_order": 1, "status": PublicationStatus.PUBLISHED},
            )
            for idx, (r_title, r_url, r_type, r_diff) in enumerate(res_list, start=1):
                Resource.objects.update_or_create(
                    learning_sheet=sheet,
                    title=r_title,
                    defaults={
                        "resource_type": r_type,
                        "external_url": r_url,
                        "difficulty": r_diff,
                        "display_order": idx,
                        "status": PublicationStatus.PUBLISHED,
                        "is_required": True,
                    },
                )

        # Seed Roadmaps
        roadmaps_spec = [
            {
                "title": "DSA Roadmap",
                "slug": "dsa-roadmap",
                "estimated_duration": "8 Weeks",
                "description": "Step-by-step path from linear data structures to graphs and interview readiness.",
                "display_order": 1,
                "steps": [
                    (
                        "Master Two Pointers & Arrays",
                        "Solve foundational two-pointer problems.",
                        None,
                        None,
                        two_pointers_sheet,
                    ),
                    (
                        "Trees & Graph Traversals",
                        "Practice BFS, DFS, and topological ordering.",
                        None,
                        trees_topic,
                        None,
                    ),
                    (
                        "Timed Mock Problem Set",
                        "Self-timed 2-problem 60-minute assessment.",
                        None,
                        None,
                        None,
                    ),
                ],
            },
            {
                "title": "Core CS Roadmap",
                "slug": "core-cs-roadmap",
                "estimated_duration": "4 Weeks",
                "description": "Essential OOPS, Operating Systems, DBMS, and Computer Networks for technical rounds.",
                "display_order": 2,
                "steps": [
                    (
                        "Object-Oriented Programming",
                        "Review SOLID principles and design patterns.",
                        subjects["oops"],
                        None,
                        None,
                    ),
                    (
                        "Operating Systems",
                        "Study processes, threads, locks, and memory.",
                        subjects["operating-systems"],
                        None,
                        None,
                    ),
                    (
                        "Database Management Systems",
                        "Understand indexing, B+ trees, and ACID.",
                        subjects["dbms"],
                        None,
                        None,
                    ),
                    (
                        "Computer Networks",
                        "Cover HTTP, TLS, DNS, and TCP internals.",
                        subjects["computer-networks"],
                        None,
                        None,
                    ),
                ],
            },
            {
                "title": "System Design Roadmap",
                "slug": "system-design-roadmap",
                "estimated_duration": "3 Weeks",
                "description": "Learn scalable architecture trade-offs for SDE-1 and internship interviews.",
                "display_order": 3,
                "steps": [
                    (
                        "Scalability Foundations",
                        "Caching, CDNs, replication, and partitioning.",
                        subjects["system-design"],
                        None,
                        None,
                    ),
                    (
                        "Architecture Case Study Practice",
                        "Draft a URL shortener & rate limiter design.",
                        None,
                        None,
                        None,
                    ),
                ],
            },
            {
                "title": "Complete Placement Roadmap",
                "slug": "complete-placement-roadmap",
                "estimated_duration": "12 Weeks",
                "description": "A structured, step-by-step learning path to become placement ready as a software engineer.",
                "display_order": 4,
                "steps": [
                    (
                        "Foundations & Setup",
                        "Get your environment ready and build core CS and programming fundamentals.",
                        None,
                        None,
                        None,
                    ),
                    (
                        "Core Computer Science",
                        "Strengthen essential CS subjects: OOPS, OS, DBMS and Computer Networks.",
                        subjects["oops"],
                        None,
                        None,
                    ),
                    (
                        "Data Structures & Algorithms",
                        "Learn key data structures, algorithms and practice problems systematically.",
                        subjects["dsa"],
                        None,
                        None,
                    ),
                    (
                        "Problem Solving & Practice",
                        "Build consistency with curated problem sets and timed assessments.",
                        None,
                        trees_topic,
                        None,
                    ),
                    (
                        "System Design",
                        "Learn to design scalable, reliable and high-level systems with real-world examples.",
                        subjects["system-design"],
                        None,
                        None,
                    ),
                    (
                        "Projects & GitHub",
                        "Build strong projects, maintain a professional GitHub profile and write clear READMEs.",
                        None,
                        None,
                        None,
                    ),
                    (
                        "Placement Preparation",
                        "Company-wise practice, interview patterns, resume building and mock interviews.",
                        subjects["dbms"],
                        None,
                        None,
                    ),
                    (
                        "Final Sprint & Interviews",
                        "Revise key concepts, take full mock interviews and get placement ready.",
                        None,
                        None,
                        None,
                    ),
                ],
            },
        ]

        for r_spec in roadmaps_spec:
            roadmap, _ = Roadmap.objects.update_or_create(
                slug=r_spec["slug"],
                defaults={
                    "title": r_spec["title"],
                    "estimated_duration": r_spec["estimated_duration"],
                    "description": r_spec["description"],
                    "display_order": r_spec["display_order"],
                    "status": PublicationStatus.PUBLISHED,
                },
            )
            for idx, (s_title, s_desc, l_subj, l_topic, l_sheet) in enumerate(
                r_spec["steps"], start=1
            ):
                RoadmapStep.objects.update_or_create(
                    roadmap=roadmap,
                    title=s_title,
                    defaults={
                        "description": s_desc,
                        "display_order": idx,
                        "linked_subject": l_subj,
                        "linked_topic": l_topic,
                        "linked_learning_sheet": l_sheet,
                    },
                )

        # Optional development-only test users (requires explicit env vars and DEBUG/dev)
        if settings.DEBUG or os.environ.get("DJANGO_ENV") == "development":
            self._seed_dev_user(
                "SEED_ADMIN_EMAIL",
                "SEED_ADMIN_PASSWORD",
                "Platform Admin",
                User.Role.SUPER_ADMIN,
                True,
            )
            self._seed_dev_user(
                "SEED_CONTENT_MANAGER_EMAIL",
                "SEED_CONTENT_MANAGER_PASSWORD",
                "Content Manager",
                User.Role.CONTENT_MANAGER,
                True,
            )
            self._seed_dev_user(
                "SEED_STUDENT_EMAIL",
                "SEED_STUDENT_PASSWORD",
                "Alex Student",
                User.Role.STUDENT,
                False,
            )

        invalidate_learning_catalog_caches()
        self.stdout.write(self.style.SUCCESS("Alpha Intern seed_data completed successfully."))

    def _seed_dev_user(
        self, email_env: str, pass_env: str, name: str, role: str, can_publish: bool
    ) -> None:
        email = os.environ.get(email_env, "").strip()
        password = os.environ.get(pass_env, "").strip()
        if not email or not password:
            return
        if User.objects.filter(email=email.lower()).exists():
            return
        user = User.objects.create_user(
            email=email,
            password=password,
            role=role,
            can_publish_content=can_publish,
            is_email_verified=True,
            is_staff=role in {User.Role.ADMIN, User.Role.SUPER_ADMIN},
            is_superuser=role == User.Role.SUPER_ADMIN,
        )
        parts = name.strip().split(" ", 1)
        sync_user_related_profiles(
            user,
            profile_data={
                "first_name": parts[0][:75],
                "last_name": parts[1][:75] if len(parts) > 1 else "",
                "timezone": "Asia/Kolkata",
                "bio": "",
            },
            student_data={} if role == User.Role.STUDENT else None,
        )
        sync_user_role_group(user)

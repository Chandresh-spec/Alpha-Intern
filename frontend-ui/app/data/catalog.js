/*
  Learning content: subjects → topics → learning sheets → resources, plus roadmaps.

  In V1 this content is managed by the Alpha Intern team from the admin panel.
  This file stands in for that API so the student screens can be built and
  reviewed now. Replace it with data from the backend (same shape):

    GET /api/subjects                 → SUBJECTS (published only, in display order)
    GET /api/roadmaps                 → ROADMAPS (published only)

  Resource links point to external services (LeetCode, YouTube, documentation).
  Video links are YouTube searches until the team picks the exact lessons.
*/

const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const lc = (slug) => `https://leetcode.com/problems/${slug}/`;
const ostep = (file) => `https://pages.cs.wisc.edu/~remzi/OSTEP/${file}`;
const wiki = (page) => `https://en.wikipedia.org/wiki/${page}`;

// Resource builders
const problem = (slug, title, level) => ({ type: "problem", title, url: lc(slug), source: "LeetCode", level });
const sqlProblem = (slug, title, level) => ({ type: "problem", title, url: lc(slug), source: "LeetCode SQL", level });
const video = (query, title) => ({ type: "video", title, url: yt(query), source: "YouTube" });
const docs = (url, title, source) => ({ type: "docs", title, url, source });
const pdf = (url, title, source) => ({ type: "pdf", title, url, source });
const link = (url, title, source) => ({ type: "link", title, url, source });

export const RESOURCE_TYPES = {
  problem: { label: "Problem", plural: "Problems" },
  video: { label: "Video", plural: "Videos" },
  docs: { label: "Docs", plural: "Docs" },
  pdf: { label: "PDF", plural: "PDFs" },
  link: { label: "Link", plural: "Links" },
};

// A learning sheet with resource groups (shown as expandable sections)
const sheet = (id, title, summary, groups) => ({
  id,
  title,
  summary,
  groups: groups.map(([groupTitle, resources], g) => ({
    title: groupTitle,
    resources: resources.map((r, i) => ({ ...r, id: `${id}-${g + 1}-${i + 1}` })),
  })),
});

const RAW_SUBJECTS = [
  {
    id: "dsa",
    code: "DSA",
    name: "Data Structures & Algorithms",
    description: "Patterns and topic-wise problem sheets, from arrays to dynamic programming.",
    topics: [
      {
        id: "arrays",
        title: "Arrays",
        sheets: [
          sheet("hashing", "Hashing", "Use hash maps and sets to trade memory for speed.", [
            ["Learn the concept", [
              video("hashing hash map interview problems", "Hash maps and sets for interviews"),
              docs(wiki("Hash_table"), "Hash table", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("contains-duplicate", "Contains Duplicate", "Easy"),
              problem("two-sum", "Two Sum", "Easy"),
              problem("valid-anagram", "Valid Anagram", "Easy"),
              problem("group-anagrams", "Group Anagrams", "Medium"),
              problem("top-k-frequent-elements", "Top K Frequent Elements", "Medium"),
            ]],
          ]),
          sheet("two-pointers", "Two Pointers", "Move two indices through a sorted array or string to avoid nested loops.", [
            ["Learn the concept", [
              video("two pointers technique explained", "Two pointers technique"),
              video("3sum two pointers explanation", "Walkthrough: 3Sum with two pointers"),
            ]],
            ["Practice problems", [
              problem("valid-palindrome", "Valid Palindrome", "Easy"),
              problem("two-sum-ii-input-array-is-sorted", "Two Sum II (sorted input)", "Medium"),
              problem("3sum", "3Sum", "Medium"),
              problem("container-with-most-water", "Container With Most Water", "Medium"),
              problem("trapping-rain-water", "Trapping Rain Water", "Hard"),
            ]],
          ]),
          sheet("sliding-window", "Sliding Window", "Keep a moving window over the input and update it in O(1) per step.", [
            ["Learn the concept", [
              video("sliding window technique explained", "Sliding window technique"),
              docs(wiki("Prefix_sum"), "Prefix sums (related technique)", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("best-time-to-buy-and-sell-stock", "Best Time to Buy and Sell Stock", "Easy"),
              problem("longest-substring-without-repeating-characters", "Longest Substring Without Repeating Characters", "Medium"),
              problem("longest-repeating-character-replacement", "Longest Repeating Character Replacement", "Medium"),
              problem("minimum-window-substring", "Minimum Window Substring", "Hard"),
            ]],
          ]),
        ],
      },
      {
        id: "searching",
        title: "Binary Search",
        sheets: [
          sheet("binary-search", "Binary Search", "Halve the search space each step, on arrays and on answers.", [
            ["Learn the concept", [
              video("binary search algorithm explained", "Binary search, step by step"),
              docs("https://cp-algorithms.com/num_methods/binary_search.html", "Binary search", "cp-algorithms"),
            ]],
            ["Practice problems", [
              problem("binary-search", "Binary Search", "Easy"),
              problem("search-in-rotated-sorted-array", "Search in Rotated Sorted Array", "Medium"),
              problem("find-minimum-in-rotated-sorted-array", "Find Minimum in Rotated Sorted Array", "Medium"),
              problem("koko-eating-bananas", "Koko Eating Bananas", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "linked-lists",
        title: "Linked Lists",
        sheets: [
          sheet("linked-list-basics", "Linked Lists", "Pointer manipulation, fast and slow pointers, and in-place reversal.", [
            ["Learn the concept", [
              video("linked list data structure explained", "Linked lists explained"),
              docs(wiki("Linked_list"), "Linked list", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("reverse-linked-list", "Reverse Linked List", "Easy"),
              problem("merge-two-sorted-lists", "Merge Two Sorted Lists", "Easy"),
              problem("linked-list-cycle", "Linked List Cycle", "Easy"),
              problem("remove-nth-node-from-end-of-list", "Remove Nth Node From End of List", "Medium"),
              problem("reorder-list", "Reorder List", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "stacks",
        title: "Stacks",
        sheets: [
          sheet("stack-patterns", "Stacks", "Matching brackets, monotonic stacks and stack-based design.", [
            ["Learn the concept", [
              video("monotonic stack explained", "Monotonic stack pattern"),
              docs(wiki("Stack_(abstract_data_type)"), "Stack (abstract data type)", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("valid-parentheses", "Valid Parentheses", "Easy"),
              problem("min-stack", "Min Stack", "Medium"),
              problem("daily-temperatures", "Daily Temperatures", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "trees",
        title: "Trees",
        sheets: [
          sheet("tree-traversals", "Tree Traversals", "DFS and BFS on binary trees, recursion on subtrees.", [
            ["Learn the concept", [
              video("binary tree traversal inorder preorder postorder level order", "Tree traversals: in, pre, post and level order"),
              docs(wiki("Tree_traversal"), "Tree traversal", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("invert-binary-tree", "Invert Binary Tree", "Easy"),
              problem("maximum-depth-of-binary-tree", "Maximum Depth of Binary Tree", "Easy"),
              problem("binary-tree-level-order-traversal", "Binary Tree Level Order Traversal", "Medium"),
            ]],
          ]),
          sheet("bst", "Binary Search Trees", "Use the ordering property to search, validate and find ancestors.", [
            ["Learn the concept", [
              video("binary search tree explained", "Binary search trees"),
              docs(wiki("Binary_search_tree"), "Binary search tree", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("validate-binary-search-tree", "Validate Binary Search Tree", "Medium"),
              problem("lowest-common-ancestor-of-a-binary-search-tree", "Lowest Common Ancestor of a BST", "Medium"),
              problem("kth-smallest-element-in-a-bst", "Kth Smallest Element in a BST", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "graphs",
        title: "Graphs",
        sheets: [
          sheet("bfs-dfs", "BFS and DFS", "Traverse grids and graphs, detect cycles, order dependencies.", [
            ["Learn the concept", [
              video("bfs dfs graph traversal explained", "BFS and DFS on graphs"),
              docs("https://cp-algorithms.com/graph/breadth-first-search.html", "Breadth-first search", "cp-algorithms"),
              docs("https://cp-algorithms.com/graph/depth-first-search.html", "Depth-first search", "cp-algorithms"),
            ]],
            ["Practice problems", [
              problem("number-of-islands", "Number of Islands", "Medium"),
              problem("clone-graph", "Clone Graph", "Medium"),
              problem("pacific-atlantic-water-flow", "Pacific Atlantic Water Flow", "Medium"),
              problem("course-schedule", "Course Schedule", "Medium"),
            ]],
          ]),
          sheet("shortest-paths", "Shortest Paths", "Dijkstra's algorithm and weighted graphs.", [
            ["Learn the concept", [
              video("dijkstra algorithm explained", "Dijkstra's algorithm"),
              docs("https://cp-algorithms.com/graph/dijkstra.html", "Dijkstra's algorithm", "cp-algorithms"),
            ]],
            ["Practice problems", [
              problem("network-delay-time", "Network Delay Time", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "recursion",
        title: "Recursion & Backtracking",
        sheets: [
          sheet("backtracking", "Backtracking", "Build candidates step by step and undo choices that fail.", [
            ["Learn the concept", [
              video("backtracking algorithm explained subsets permutations", "Backtracking: subsets and permutations"),
              docs(wiki("Backtracking"), "Backtracking", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("subsets", "Subsets", "Medium"),
              problem("permutations", "Permutations", "Medium"),
              problem("combination-sum", "Combination Sum", "Medium"),
              problem("n-queens", "N-Queens", "Hard"),
            ]],
          ]),
        ],
      },
      {
        id: "dp",
        title: "Dynamic Programming",
        sheets: [
          sheet("dp-1d", "1D Dynamic Programming", "Define a state, write the recurrence, then tabulate.", [
            ["Learn the concept", [
              video("dynamic programming for beginners", "Dynamic programming from scratch"),
              docs("https://cp-algorithms.com/dynamic_programming/intro-to-dp.html", "Introduction to dynamic programming", "cp-algorithms"),
            ]],
            ["Practice problems", [
              problem("climbing-stairs", "Climbing Stairs", "Easy"),
              problem("house-robber", "House Robber", "Medium"),
              problem("coin-change", "Coin Change", "Medium"),
              problem("longest-increasing-subsequence", "Longest Increasing Subsequence", "Medium"),
            ]],
          ]),
          sheet("dp-2d", "2D Dynamic Programming", "Grid and two-string problems with a 2-D table.", [
            ["Learn the concept", [
              video("2d dynamic programming longest common subsequence", "2-D DP and LCS"),
            ]],
            ["Practice problems", [
              problem("longest-common-subsequence", "Longest Common Subsequence", "Medium"),
              problem("word-break", "Word Break", "Medium"),
            ]],
          ]),
        ],
      },
    ],
  },
  {
    id: "oops",
    code: "OOPS",
    name: "Object-Oriented Programming",
    description: "Core OOP concepts and the interview questions built on them.",
    topics: [
      {
        id: "oop-foundations",
        title: "Foundations",
        sheets: [
          sheet("classes-objects", "Classes and Objects", "State, behaviour, constructors and object lifetime.", [
            ["Learn the concept", [
              video("classes and objects oop explained", "Classes and objects"),
              docs("https://docs.oracle.com/javase/tutorial/java/concepts/", "Object-oriented programming concepts", "Oracle Java Tutorials"),
              docs("https://docs.oracle.com/javase/tutorial/java/javaOO/classes.html", "Classes", "Oracle Java Tutorials"),
            ]],
          ]),
          sheet("encapsulation-abstraction", "Encapsulation and Abstraction", "Hide data behind methods and expose only what callers need.", [
            ["Learn the concept", [
              video("encapsulation vs abstraction oop interview", "Encapsulation vs abstraction"),
              docs("https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html", "Abstract methods and classes", "Oracle Java Tutorials"),
            ]],
          ]),
        ],
      },
      {
        id: "oop-inheritance",
        title: "Inheritance & Polymorphism",
        sheets: [
          sheet("inheritance", "Inheritance", "Reuse behaviour through subclasses, and when to prefer composition.", [
            ["Learn the concept", [
              video("inheritance vs composition oop", "Inheritance vs composition"),
              docs("https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html", "Inheritance", "Oracle Java Tutorials"),
            ]],
          ]),
          sheet("polymorphism", "Polymorphism", "Overloading, overriding and dynamic dispatch.", [
            ["Learn the concept", [
              video("polymorphism overloading overriding explained", "Overloading and overriding"),
              docs("https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html", "Polymorphism", "Oracle Java Tutorials"),
            ]],
          ]),
        ],
      },
      {
        id: "oop-design",
        title: "Design",
        sheets: [
          sheet("solid", "SOLID Principles", "Five principles for code that is easy to change.", [
            ["Learn the concept", [
              video("SOLID principles explained with examples", "SOLID with examples"),
              docs(wiki("SOLID"), "SOLID", "Wikipedia"),
            ]],
          ]),
          sheet("design-patterns", "Design Patterns", "Singleton, factory, observer and strategy, with interview examples.", [
            ["Learn the concept", [
              video("design patterns singleton factory observer strategy", "Common design patterns"),
              link("https://refactoring.guru/design-patterns", "Design patterns catalogue", "Refactoring.Guru"),
            ]],
            ["Practice problems", [
              problem("lru-cache", "LRU Cache", "Medium"),
              problem("design-twitter", "Design Twitter", "Medium"),
            ]],
          ]),
        ],
      },
    ],
  },
  {
    id: "cn",
    code: "CN",
    name: "Computer Networks",
    description: "Networking fundamentals that come up in placement interviews.",
    topics: [
      {
        id: "cn-models",
        title: "Network Models",
        sheets: [
          sheet("osi-tcpip", "OSI and TCP/IP Models", "The layers, what each does, and where common protocols sit.", [
            ["Learn the concept", [
              video("osi model explained", "The OSI model"),
              docs(wiki("OSI_model"), "OSI model", "Wikipedia"),
              docs(wiki("Internet_protocol_suite"), "Internet protocol suite (TCP/IP)", "Wikipedia"),
            ]],
          ]),
        ],
      },
      {
        id: "cn-transport",
        title: "Transport Layer",
        sheets: [
          sheet("tcp-udp", "TCP and UDP", "Connections, the three-way handshake, reliability and flow control.", [
            ["Learn the concept", [
              video("tcp vs udp three way handshake", "TCP vs UDP and the handshake"),
              docs("https://datatracker.ietf.org/doc/html/rfc9293", "RFC 9293: Transmission Control Protocol", "IETF"),
              docs("https://datatracker.ietf.org/doc/html/rfc768", "RFC 768: User Datagram Protocol", "IETF"),
            ]],
          ]),
        ],
      },
      {
        id: "cn-application",
        title: "Application Layer",
        sheets: [
          sheet("http-https", "HTTP and HTTPS", "Requests, responses, status codes and TLS.", [
            ["Learn the concept", [
              video("http vs https how tls works", "HTTP, HTTPS and TLS"),
              docs("https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview", "An overview of HTTP", "MDN"),
              docs("https://www.cloudflare.com/learning/ssl/what-is-https/", "What is HTTPS?", "Cloudflare"),
            ]],
          ]),
          sheet("dns", "DNS", "How a domain name becomes an IP address.", [
            ["Learn the concept", [
              video("how dns works", "How DNS works"),
              docs("https://www.cloudflare.com/learning/dns/what-is-dns/", "What is DNS?", "Cloudflare"),
            ]],
          ]),
        ],
      },
    ],
  },
  {
    id: "os",
    code: "OS",
    name: "Operating Systems",
    description: "Processes, threads, memory and synchronisation.",
    topics: [
      {
        id: "os-processes",
        title: "Processes",
        sheets: [
          sheet("processes-threads", "Processes and Threads", "What a process is, how threads share it, and the process API.", [
            ["Learn the concept", [
              video("process vs thread operating system", "Process vs thread"),
              pdf(ostep("cpu-intro.pdf"), "The abstraction: the process", "OSTEP"),
              pdf(ostep("threads-intro.pdf"), "Concurrency: an introduction", "OSTEP"),
            ]],
          ]),
          sheet("cpu-scheduling", "CPU Scheduling", "FCFS, SJF, round robin and priority scheduling.", [
            ["Learn the concept", [
              video("cpu scheduling algorithms fcfs sjf round robin", "Scheduling algorithms"),
              pdf(ostep("cpu-sched.pdf"), "Scheduling: introduction", "OSTEP"),
            ]],
          ]),
        ],
      },
      {
        id: "os-memory",
        title: "Memory Management",
        sheets: [
          sheet("paging", "Paging and Virtual Memory", "Pages, frames, page tables and the TLB.", [
            ["Learn the concept", [
              video("paging virtual memory explained", "Paging and virtual memory"),
              pdf(ostep("vm-paging.pdf"), "Paging: introduction", "OSTEP"),
              pdf(ostep("vm-tlbs.pdf"), "Paging: faster translations (TLBs)", "OSTEP"),
            ]],
          ]),
        ],
      },
      {
        id: "os-concurrency",
        title: "Concurrency",
        sheets: [
          sheet("synchronization", "Locks and Synchronisation", "Critical sections, mutexes, semaphores and race conditions.", [
            ["Learn the concept", [
              video("mutex vs semaphore explained", "Mutex vs semaphore"),
              pdf(ostep("threads-locks.pdf"), "Locks", "OSTEP"),
            ]],
          ]),
          sheet("deadlocks", "Deadlocks", "The four conditions, prevention and avoidance.", [
            ["Learn the concept", [
              video("deadlock conditions prevention avoidance bankers algorithm", "Deadlocks and the banker's algorithm"),
              pdf(ostep("threads-bugs.pdf"), "Common concurrency problems", "OSTEP"),
            ]],
          ]),
        ],
      },
    ],
  },
  {
    id: "dbms",
    code: "DBMS",
    name: "Database Management Systems",
    description: "Database design, SQL, transactions and indexing.",
    topics: [
      {
        id: "db-design",
        title: "Database Design",
        sheets: [
          sheet("normalization", "ER Model and Normalisation", "Entities, relationships and normal forms up to BCNF.", [
            ["Learn the concept", [
              video("database normalization 1nf 2nf 3nf bcnf", "Normal forms, 1NF to BCNF"),
              docs(wiki("Entity-relationship_model"), "Entity-relationship model", "Wikipedia"),
              docs(wiki("Database_normalization"), "Database normalisation", "Wikipedia"),
            ]],
          ]),
        ],
      },
      {
        id: "db-sql",
        title: "SQL",
        sheets: [
          sheet("sql-joins", "Joins", "Inner, left, right and self joins.", [
            ["Learn the concept", [
              video("sql joins explained", "SQL joins"),
              docs("https://www.postgresql.org/docs/current/tutorial-join.html", "Joins between tables", "PostgreSQL docs"),
            ]],
            ["Practice problems", [
              sqlProblem("combine-two-tables", "Combine Two Tables", "Easy"),
              sqlProblem("employees-earning-more-than-their-managers", "Employees Earning More Than Their Managers", "Easy"),
            ]],
          ]),
          sheet("sql-aggregation", "Aggregation and Subqueries", "GROUP BY, HAVING and nested queries.", [
            ["Learn the concept", [
              video("sql group by having subquery", "GROUP BY, HAVING and subqueries"),
              docs("https://www.postgresql.org/docs/current/tutorial-agg.html", "Aggregate functions", "PostgreSQL docs"),
            ]],
            ["Practice problems", [
              sqlProblem("second-highest-salary", "Second Highest Salary", "Medium"),
              sqlProblem("department-highest-salary", "Department Highest Salary", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "db-transactions",
        title: "Transactions & Indexing",
        sheets: [
          sheet("acid", "Transactions and ACID", "Atomicity, consistency, isolation, durability and isolation levels.", [
            ["Learn the concept", [
              video("acid properties transactions isolation levels", "ACID and isolation levels"),
              docs("https://www.postgresql.org/docs/current/tutorial-transactions.html", "Transactions", "PostgreSQL docs"),
              docs("https://www.postgresql.org/docs/current/transaction-iso.html", "Transaction isolation", "PostgreSQL docs"),
            ]],
          ]),
          sheet("indexing", "Indexing", "B-trees, when an index helps and when it doesn't.", [
            ["Learn the concept", [
              video("database indexing b tree explained", "How database indexes work"),
              docs("https://www.postgresql.org/docs/current/indexes-intro.html", "Indexes: introduction", "PostgreSQL docs"),
              docs(wiki("B-tree"), "B-tree", "Wikipedia"),
            ]],
          ]),
        ],
      },
    ],
  },
  {
    id: "system-design",
    code: "SD",
    name: "System Design",
    description: "Fundamentals and topic-wise material for design rounds.",
    topics: [
      {
        id: "sd-fundamentals",
        title: "Fundamentals",
        sheets: [
          sheet("scalability", "Scalability Basics", "Vertical vs horizontal scaling, latency and throughput.", [
            ["Learn the concept", [
              video("system design scalability basics", "Scalability basics"),
              link("https://github.com/donnemartin/system-design-primer", "The System Design Primer", "GitHub"),
            ]],
          ]),
          sheet("load-balancing", "Load Balancing", "Algorithms, health checks and L4 vs L7 balancers.", [
            ["Learn the concept", [
              video("load balancer system design", "Load balancers"),
              docs(wiki("Load_balancing_(computing)"), "Load balancing", "Wikipedia"),
            ]],
          ]),
          sheet("caching", "Caching", "Cache placement, eviction policies and invalidation.", [
            ["Learn the concept", [
              video("caching system design interview", "Caching for system design"),
              docs(wiki("Cache_(computing)"), "Cache (computing)", "Wikipedia"),
            ]],
            ["Practice problems", [
              problem("lru-cache", "LRU Cache", "Medium"),
            ]],
          ]),
        ],
      },
      {
        id: "sd-data",
        title: "Data at Scale",
        sheets: [
          sheet("sharding", "Database Scaling and Sharding", "Replication, partitioning and consistent hashing.", [
            ["Learn the concept", [
              video("database sharding consistent hashing", "Sharding and consistent hashing"),
              docs(wiki("Shard_(database_architecture)"), "Shard (database architecture)", "Wikipedia"),
              docs(wiki("Consistent_hashing"), "Consistent hashing", "Wikipedia"),
            ]],
          ]),
          sheet("cap", "CAP Theorem", "Consistency, availability and partition tolerance trade-offs.", [
            ["Learn the concept", [
              video("cap theorem explained", "The CAP theorem"),
              docs(wiki("CAP_theorem"), "CAP theorem", "Wikipedia"),
            ]],
          ]),
        ],
      },
      {
        id: "sd-cases",
        title: "Case Studies",
        sheets: [
          sheet("url-shortener", "Design a URL Shortener", "Requirements, API, ID generation, storage and caching.", [
            ["Learn the concept", [
              video("design url shortener system design interview", "URL shortener walkthrough"),
              link("https://github.com/donnemartin/system-design-primer", "Worked solutions in the System Design Primer", "GitHub"),
            ]],
          ]),
        ],
      },
    ],
  },
];

// Attach parent references so screens can build breadcrumbs.
export const SUBJECTS = RAW_SUBJECTS.map((s) => ({
  ...s,
  topics: s.topics.map((t) => ({
    ...t,
    sheets: t.sheets.map((sh) => ({
      ...sh,
      subjectId: s.id,
      topicId: t.id,
      topicTitle: t.title,
      resourceCount: sh.groups.reduce((n, g) => n + g.resources.length, 0),
    })),
  })),
}));

export const ALL_SHEETS = SUBJECTS.flatMap((s) => s.topics.flatMap((t) => t.sheets));
export const ALL_RESOURCES = ALL_SHEETS.flatMap((sh) =>
  sh.groups.flatMap((g) => g.resources.map((r) => ({ ...r, sheetId: sh.id, subjectId: sh.subjectId })))
);

export const getSubject = (id) => SUBJECTS.find((s) => s.id === id);
export const getSheet = (id) => ALL_SHEETS.find((s) => s.id === id);
export const getResource = (id) => ALL_RESOURCES.find((r) => r.id === id);
export const sheetResources = (sh) => sh.groups.flatMap((g) => g.resources);
export const subjectSheets = (s) => s.topics.flatMap((t) => t.sheets);
export const subjectResources = (s) => subjectSheets(s).flatMap(sheetResources);

export const ROADMAPS = [
  {
    id: "dsa",
    title: "DSA Roadmap",
    description: "Go from arrays to dynamic programming one pattern at a time. Each module is a set of sheets you finish before moving on.",
    level: "Beginner",
    skills: ["Hash maps", "Two pointers", "Binary search", "Linked lists", "Trees", "Graphs", "Backtracking", "Dynamic programming"],
    steps: [
      { title: "Arrays and hashing", about: "The base for almost everything else. Learn when a hash map turns O(n²) into O(n).", sheets: ["hashing"] },
      { title: "Two pointers and sliding window", about: "Walk through arrays and strings with two indices instead of nested loops.", sheets: ["two-pointers", "sliding-window"] },
      { title: "Binary search", about: "Search sorted data, and learn to binary search on the answer itself.", sheets: ["binary-search"] },
      { title: "Linked lists and stacks", about: "Pointer handling, reversal, and the stack patterns that show up in OA rounds.", sheets: ["linked-list-basics", "stack-patterns"] },
      { title: "Trees", about: "Traversals, recursion on trees, and binary search trees.", sheets: ["tree-traversals", "bst"] },
      { title: "Graphs", about: "BFS, DFS and shortest paths, with grid problems you will actually see.", sheets: ["bfs-dfs", "shortest-paths"] },
      { title: "Backtracking", about: "Generate subsets, permutations and combinations without getting lost.", sheets: ["backtracking"] },
      { title: "Dynamic programming", about: "1D and 2D DP, starting from recursion and building up to tables.", sheets: ["dp-1d", "dp-2d"] },
    ],
  },
  {
    id: "core-cs",
    title: "Core CS Roadmap",
    description: "The theory rounds: OOPS, DBMS, operating systems and networks, in the order interviewers usually ask them.",
    level: "Beginner",
    skills: ["OOP principles", "Normalization", "SQL", "Transactions", "Processes", "Memory", "Concurrency", "Networking"],
    steps: [
      { title: "OOP foundations", about: "Classes, encapsulation, inheritance and polymorphism, with the examples interviewers like.", sheets: ["classes-objects", "encapsulation-abstraction", "inheritance", "polymorphism"] },
      { title: "DBMS design and SQL", about: "Normal forms, joins and aggregation queries.", sheets: ["normalization", "sql-joins", "sql-aggregation"] },
      { title: "Transactions and indexing", about: "ACID, isolation levels and how indexes speed up reads.", sheets: ["acid", "indexing"] },
      { title: "Processes and scheduling", about: "Processes vs threads and the classic CPU scheduling algorithms.", sheets: ["processes-threads", "cpu-scheduling"] },
      { title: "Memory and concurrency", about: "Paging, synchronization and deadlocks.", sheets: ["paging", "synchronization", "deadlocks"] },
      { title: "Networking essentials", about: "OSI and TCP/IP, TCP vs UDP, HTTP and DNS.", sheets: ["osi-tcpip", "tcp-udp", "http-https", "dns"] },
    ],
  },
  {
    id: "system-design",
    title: "System Design Roadmap",
    description: "The basics you need before your first design round, ending with a full case study.",
    level: "Intermediate",
    skills: ["Scalability", "Load balancing", "Caching", "Sharding", "CAP theorem", "Case studies"],
    steps: [
      { title: "Scalability basics", about: "Vertical vs horizontal scaling and where systems usually break.", sheets: ["scalability"] },
      { title: "Load balancing and caching", about: "Spread traffic and avoid hitting the database for every request.", sheets: ["load-balancing", "caching"] },
      { title: "Data at scale", about: "Sharding, replication and the trade-offs behind CAP.", sheets: ["sharding", "cap"] },
      { title: "First case study", about: "Put it together by designing a URL shortener end to end.", sheets: ["url-shortener"] },
    ],
  },
  {
    id: "placement",
    title: "Complete Placement Roadmap",
    description: "Everything for placement season in one path, mixing DSA, core subjects and system design so you revise as you go.",
    level: "All levels",
    skills: ["DSA patterns", "OOP and SOLID", "Trees and graphs", "DBMS", "Operating systems", "Networks", "Dynamic programming", "System design"],
    steps: [
      { title: "DSA core patterns", about: "Hashing, two pointers, binary search and linked lists.", sheets: ["hashing", "two-pointers", "binary-search", "linked-list-basics"] },
      { title: "OOP and design principles", about: "The OOP questions every company asks, plus SOLID.", sheets: ["classes-objects", "polymorphism", "solid"] },
      { title: "DSA: trees and graphs", about: "Traversals and graph search.", sheets: ["tree-traversals", "bfs-dfs"] },
      { title: "DBMS and SQL", about: "Normalization, joins and transactions.", sheets: ["normalization", "sql-joins", "acid"] },
      { title: "Operating systems", about: "Processes, paging and deadlocks.", sheets: ["processes-threads", "paging", "deadlocks"] },
      { title: "Computer networks", about: "The layers, TCP vs UDP, and what happens over HTTPS.", sheets: ["osi-tcpip", "tcp-udp", "http-https"] },
      { title: "DSA: dynamic programming", about: "1D and 2D DP for the harder coding rounds.", sheets: ["dp-1d", "dp-2d"] },
      { title: "System design basics", about: "Scalability, caching and one case study.", sheets: ["scalability", "caching", "url-shortener"] },
    ],
  },
];

export const getRoadmap = (id) => ROADMAPS.find((r) => r.id === id);

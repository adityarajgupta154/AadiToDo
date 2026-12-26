import type { TaskTrack } from '@/types';

export interface CodehelpLecture {
  lectureNo: number;
  playlistIndex: number;
  durationMin: number | null;
  durationLabel: string;
  estimated: boolean;
  title: string;
  videoId?: string;
  topicTag: string;
  track: TaskTrack;
  quizTopic?: string;
  a2zSection?: string;
}

export interface CodehelpPlaylistData {
  playlistId: string;
  playlistUrl: string;
  title: string;
  channel: string;
  snapshotDate: string;
  /** Whether youtube.com/watch?list=<id>&index=<n> resolves directly to the lecture. */
  indexPatternVerified: boolean;
  lectures: CodehelpLecture[];
}

export const CODEHELP_PLAYLIST_ID = "PLDzeHZWIZsTqNW1gvXXAicBgku9uPZeOC";
export const CODEHELP_PLAYLIST_URL = "https://www.youtube.com/playlist?list=PLDzeHZWIZsTqNW1gvXXAicBgku9uPZeOC";
export const CODEHELP_ATTRIBUTION =
  'Playlist by CodeHelp - by Babbar. Not affiliated.';

export const CODEHELP_JAVA_PLAYLIST: CodehelpPlaylistData = {
  playlistId: "PLDzeHZWIZsTqNW1gvXXAicBgku9uPZeOC",
  playlistUrl: "https://www.youtube.com/playlist?list=PLDzeHZWIZsTqNW1gvXXAicBgku9uPZeOC",
  title: "DSA Complete Series (Java) by CodeHelp -",
  channel: "Babbar",
  snapshotDate: "2026-12-26",
  indexPatternVerified: false,
  lectures: [
  {
    "lectureNo": 0,
    "playlistIndex": 1,
    "durationMin": 10,
    "durationLabel": "9:09",
    "estimated": false,
    "title": "DSA Complete Series: Data Structures & Algorithms, 150 day Challenge",
    "videoId": "X2NVOSNBbxU",
    "topicTag": "Series Intro",
    "track": "java"
  },
  {
    "lectureNo": 1,
    "playlistIndex": 2,
    "durationMin": 77,
    "durationLabel": "1:16:09",
    "estimated": false,
    "title": "Flowchart & Pseudocode + Basics",
    "videoId": "qnDhYSj4uv0",
    "topicTag": "Java Basics & Setup",
    "track": "java"
  },
  {
    "lectureNo": 2,
    "playlistIndex": 3,
    "durationMin": 15,
    "durationLabel": "14:55",
    "estimated": false,
    "title": "How a Java Program Run",
    "videoId": "n_5IuAS0PWI",
    "topicTag": "Java Basics & Setup",
    "track": "java"
  },
  {
    "lectureNo": 3,
    "playlistIndex": 4,
    "durationMin": 9,
    "durationLabel": "8:29",
    "estimated": false,
    "title": "IDE Setup for Coding",
    "videoId": "8wg2xhs5At0",
    "topicTag": "Java Basics & Setup",
    "track": "java"
  },
  {
    "lectureNo": 4,
    "playlistIndex": 5,
    "durationMin": 23,
    "durationLabel": "22:38",
    "estimated": false,
    "title": "Write your FIRST Java Program",
    "videoId": "A7SWYqH4VSk",
    "topicTag": "Java Basics & Setup",
    "track": "java"
  },
  {
    "lectureNo": 5,
    "playlistIndex": 6,
    "durationMin": 16,
    "durationLabel": "15:17",
    "estimated": false,
    "title": "VARIABLES in Java",
    "videoId": "6WOkDnYr-Ow",
    "topicTag": "Variables",
    "track": "java",
    "quizTopic": "java-variables",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 6,
    "playlistIndex": 7,
    "durationMin": 28,
    "durationLabel": "27:37",
    "estimated": false,
    "title": "DataTypes in Java",
    "videoId": "JT-MZoicmsk",
    "topicTag": "Data Types",
    "track": "java",
    "quizTopic": "java-variables",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 7,
    "playlistIndex": 8,
    "durationMin": 31,
    "durationLabel": "30:29",
    "estimated": false,
    "title": "Operators in Java",
    "videoId": "1CJJ61ga0JU",
    "topicTag": "Operators",
    "track": "java",
    "quizTopic": "java-operators",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 8,
    "playlistIndex": 9,
    "durationMin": 13,
    "durationLabel": "12:01",
    "estimated": false,
    "title": "Input/Output in Java",
    "videoId": "MmATIPs1gEk",
    "topicTag": "Input/Output",
    "track": "java",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 9,
    "playlistIndex": 10,
    "durationMin": 35,
    "durationLabel": "34:38",
    "estimated": false,
    "title": "Conditionals in Java",
    "videoId": "Xy18VW4oB1Q",
    "topicTag": "Conditionals",
    "track": "java",
    "quizTopic": "java-conditionals",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 10,
    "playlistIndex": 11,
    "durationMin": 69,
    "durationLabel": "1:08:59",
    "estimated": false,
    "title": "Loops in Java",
    "videoId": "gc5p4SW71P8",
    "topicTag": "Loops",
    "track": "java",
    "quizTopic": "java-loops",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 11,
    "playlistIndex": 12,
    "durationMin": 127,
    "durationLabel": "2:06:33",
    "estimated": false,
    "title": "Solve any PATTERN Printing Problem using this TRICK",
    "videoId": "AWHn2IimUiY",
    "topicTag": "Patterns",
    "track": "java",
    "quizTopic": "java-loops",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 12,
    "playlistIndex": 13,
    "durationMin": 59,
    "durationLabel": "58:17",
    "estimated": false,
    "title": "Methods in Java",
    "topicTag": "Methods",
    "track": "java",
    "quizTopic": "java-methods"
  },
  {
    "lectureNo": 13,
    "playlistIndex": 14,
    "durationMin": 80,
    "durationLabel": "1:19:23",
    "estimated": false,
    "title": "Arrays in Java",
    "topicTag": "Arrays",
    "track": "java",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 14,
    "playlistIndex": 15,
    "durationMin": 67,
    "durationLabel": "1:06:44",
    "estimated": false,
    "title": "Strings in Java",
    "topicTag": "Strings",
    "track": "java",
    "quizTopic": "java-strings",
    "a2zSection": "strings-basic-and-medium"
  },
  {
    "lectureNo": 15,
    "playlistIndex": 16,
    "durationMin": 77,
    "durationLabel": "1:16:36",
    "estimated": false,
    "title": "Basic Maths needed for DSA",
    "topicTag": "Basic Maths",
    "track": "java",
    "a2zSection": "maths"
  },
  {
    "lectureNo": 16,
    "playlistIndex": 17,
    "durationMin": 45,
    "durationLabel": "44:10",
    "estimated": false,
    "title": "Intro to OOPs Concepts",
    "topicTag": "OOP Intro",
    "track": "java",
    "quizTopic": "java-oop-basics"
  },
  {
    "lectureNo": 17,
    "playlistIndex": 18,
    "durationMin": 31,
    "durationLabel": "30:01",
    "estimated": false,
    "title": "Classes, Objects, Constructors, Object Lifecycle in JAVA",
    "topicTag": "Constructors",
    "track": "java",
    "quizTopic": "java-constructors"
  },
  {
    "lectureNo": 18,
    "playlistIndex": 19,
    "durationMin": 34,
    "durationLabel": "33:08",
    "estimated": false,
    "title": "Encapsulation in JAVA",
    "topicTag": "Encapsulation",
    "track": "java",
    "quizTopic": "java-encapsulation"
  },
  {
    "lectureNo": 19,
    "playlistIndex": 20,
    "durationMin": 96,
    "durationLabel": "1:35:58",
    "estimated": false,
    "title": "Inheritance in Java",
    "topicTag": "Inheritance",
    "track": "java",
    "quizTopic": "java-inheritance"
  },
  {
    "lectureNo": 20,
    "playlistIndex": 21,
    "durationMin": 39,
    "durationLabel": "38:10",
    "estimated": false,
    "title": "Polymorphism in Java",
    "topicTag": "Polymorphism",
    "track": "java",
    "quizTopic": "java-polymorphism"
  },
  {
    "lectureNo": 21,
    "playlistIndex": 22,
    "durationMin": 56,
    "durationLabel": "55:49",
    "estimated": false,
    "title": "Abstraction in Java",
    "topicTag": "Abstraction",
    "track": "java",
    "quizTopic": "java-interfaces"
  },
  {
    "lectureNo": 22,
    "playlistIndex": 23,
    "durationMin": 38,
    "durationLabel": "37:28",
    "estimated": false,
    "title": "Time & Space Complexity",
    "topicTag": "Complexity",
    "track": "java",
    "quizTopic": "java-complexity",
    "a2zSection": "beginner-problems"
  },
  {
    "lectureNo": 23,
    "playlistIndex": 24,
    "durationMin": 85,
    "durationLabel": "1:24:47",
    "estimated": false,
    "title": "Java Collection Framework (Part-1)",
    "topicTag": "Collections",
    "track": "java",
    "quizTopic": "java-collections"
  },
  {
    "lectureNo": 24,
    "playlistIndex": 25,
    "durationMin": 58,
    "durationLabel": "57:46",
    "estimated": false,
    "title": "Java Collection Framework (Part-2)",
    "topicTag": "Collections",
    "track": "java",
    "quizTopic": "java-collections"
  },
  {
    "lectureNo": 25,
    "playlistIndex": 26,
    "durationMin": 66,
    "durationLabel": "1:05:07",
    "estimated": false,
    "title": "Java Collection Framework (Part-3)",
    "topicTag": "Collections",
    "track": "java",
    "quizTopic": "java-collections"
  },
  {
    "lectureNo": 26,
    "playlistIndex": 27,
    "durationMin": 60,
    "durationLabel": "59:21",
    "estimated": false,
    "title": "Bitwise Operators in Java",
    "topicTag": "Bitwise",
    "track": "java",
    "quizTopic": "java-operators",
    "a2zSection": "bit-manipulation"
  },
  {
    "lectureNo": 27,
    "playlistIndex": 28,
    "durationMin": 45,
    "durationLabel": "45:00",
    "estimated": false,
    "title": "Array Problem Solving Part-1",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 28,
    "playlistIndex": 29,
    "durationMin": 49,
    "durationLabel": "48:56",
    "estimated": false,
    "title": "Array Manipulation Problems",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 29,
    "playlistIndex": 30,
    "durationMin": 26,
    "durationLabel": "25:36",
    "estimated": false,
    "title": "Array Problem Solving Part-3",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 30,
    "playlistIndex": 31,
    "durationMin": 42,
    "durationLabel": "41:51",
    "estimated": false,
    "title": "Array Problem Solving Part-4",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 31,
    "playlistIndex": 32,
    "durationMin": 18,
    "durationLabel": "17:07",
    "estimated": false,
    "title": "Missing Elements from an Array of Duplicates",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 32,
    "playlistIndex": 33,
    "durationMin": 25,
    "durationLabel": "24:57",
    "estimated": false,
    "title": "Maximum Sum Contiguous SubArray (Kadane's Algorithm)",
    "topicTag": "Arrays",
    "track": "dsa",
    "quizTopic": "java-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 33,
    "playlistIndex": 34,
    "durationMin": 33,
    "durationLabel": "32:07",
    "estimated": false,
    "title": "Solving 2D Array Problems",
    "topicTag": "2D Arrays",
    "track": "dsa",
    "quizTopic": "java-2d-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 34,
    "playlistIndex": 35,
    "durationMin": 46,
    "durationLabel": "45:56",
    "estimated": false,
    "title": "Rotate and Spiral Print a Matrix",
    "topicTag": "2D Arrays",
    "track": "dsa",
    "quizTopic": "java-2d-arrays",
    "a2zSection": "arrays"
  },
  {
    "lectureNo": 35,
    "playlistIndex": 36,
    "durationMin": 44,
    "durationLabel": "43:50",
    "estimated": false,
    "title": "Sorting Algorithms",
    "topicTag": "Sorting",
    "track": "dsa",
    "a2zSection": "sorting"
  },
  {
    "lectureNo": 36,
    "playlistIndex": 37,
    "durationMin": 41,
    "durationLabel": "40:17",
    "estimated": false,
    "title": "Binary Search in 1 Video",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 37,
    "playlistIndex": 38,
    "durationMin": 35,
    "durationLabel": "34:33",
    "estimated": false,
    "title": "Upper/Lower Bound, Number of Occurrences (Binary Search)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 38,
    "playlistIndex": 39,
    "durationMin": 19,
    "durationLabel": "18:49",
    "estimated": false,
    "title": "Find PEAK of MOUNTAIN Array",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 39,
    "playlistIndex": 40,
    "durationMin": 35,
    "durationLabel": "34:24",
    "estimated": false,
    "title": "Search in a Rotated Sorted Array",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 40,
    "playlistIndex": 41,
    "durationMin": 40,
    "durationLabel": "39:43",
    "estimated": false,
    "title": "Binary Search on Answers PATTERN",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 41,
    "playlistIndex": 42,
    "durationMin": 40,
    "durationLabel": "39:31",
    "estimated": false,
    "title": "Book Allocation Problem (Min-Max Binary Search Pattern)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 42,
    "playlistIndex": 43,
    "durationMin": 38,
    "durationLabel": "37:30",
    "estimated": false,
    "title": "Painter's Partition Problem",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 43,
    "playlistIndex": 44,
    "durationMin": 33,
    "durationLabel": "32:41",
    "estimated": false,
    "title": "Aggressive Cows Problem",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 44,
    "playlistIndex": 45,
    "durationMin": 28,
    "durationLabel": "27:18",
    "estimated": false,
    "title": "EKO SPOJ Problem (Binary Search)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 45,
    "playlistIndex": 46,
    "durationMin": 48,
    "durationLabel": "47:16",
    "estimated": false,
    "title": "ROTI PRATA SPOJ Problem",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 46,
    "playlistIndex": 47,
    "durationMin": 15,
    "durationLabel": "14:59",
    "estimated": false,
    "title": "Search in Nearly Sorted Array (Binary Search)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 47,
    "playlistIndex": 48,
    "durationMin": 30,
    "durationLabel": "29:59",
    "estimated": false,
    "title": "Find Single Non-Duplicate element using Binary Search",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 48,
    "playlistIndex": 49,
    "durationMin": 24,
    "durationLabel": "23:08",
    "estimated": false,
    "title": "Search in 2D Matrix I and II (Binary Search)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 49,
    "playlistIndex": 50,
    "durationMin": 30,
    "durationLabel": "29:20",
    "estimated": false,
    "title": "Row with Maximum 1's (Binary Search)",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 50,
    "playlistIndex": 51,
    "durationMin": 28,
    "durationLabel": "28:00",
    "estimated": false,
    "title": "Unbounded Search using Binary Search Concept",
    "topicTag": "Binary Search",
    "track": "dsa",
    "a2zSection": "binary-search"
  },
  {
    "lectureNo": 51,
    "playlistIndex": 52,
    "durationMin": 34,
    "durationLabel": "33:48",
    "estimated": false,
    "title": "Reverse Words in a Strings",
    "topicTag": "Strings",
    "track": "dsa",
    "quizTopic": "java-strings",
    "a2zSection": "strings-basic-and-medium"
  },
  {
    "lectureNo": 52,
    "playlistIndex": 53,
    "durationMin": 37,
    "durationLabel": "36:02",
    "estimated": false,
    "title": "String Interview Questions Part-2",
    "topicTag": "Strings",
    "track": "dsa",
    "quizTopic": "java-strings",
    "a2zSection": "strings-basic-and-medium"
  },
  {
    "lectureNo": 53,
    "playlistIndex": 54,
    "durationMin": 27,
    "durationLabel": "26:52",
    "estimated": false,
    "title": "String Interview Problems Part-3",
    "topicTag": "Strings",
    "track": "dsa",
    "quizTopic": "java-strings",
    "a2zSection": "strings-basic-and-medium"
  },
  {
    "lectureNo": 54,
    "playlistIndex": 55,
    "durationMin": 61,
    "durationLabel": "1:00:22",
    "estimated": false,
    "title": "Recursion Basics (Recursion Series Day-1)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 55,
    "playlistIndex": 56,
    "durationMin": 43,
    "durationLabel": "42:48",
    "estimated": false,
    "title": "Recursive Time & Space Complexity (Recursion Day-2)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 56,
    "playlistIndex": 57,
    "durationMin": 15,
    "durationLabel": "15:00",
    "estimated": false,
    "title": "Climbing Stairs problem (Recursion Day-3)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 57,
    "playlistIndex": 58,
    "durationMin": 55,
    "durationLabel": "54:42",
    "estimated": false,
    "title": "Recursion Basics (Recursion Day-4)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 58,
    "playlistIndex": 59,
    "durationMin": 28,
    "durationLabel": "27:01",
    "estimated": false,
    "title": "Recursive BINARY SEARCH (Recursion Day-5)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 59,
    "playlistIndex": 60,
    "durationMin": 27,
    "durationLabel": "26:49",
    "estimated": false,
    "title": "Subsequences of String (Recursion Day-6)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 60,
    "playlistIndex": 61,
    "durationMin": 25,
    "durationLabel": "24:21",
    "estimated": false,
    "title": "House Robber Problem (Recursion Day-7)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 61,
    "playlistIndex": 62,
    "durationMin": 32,
    "durationLabel": "31:01",
    "estimated": false,
    "title": "Coin Change 2 Problem (Recursion Day-8)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 62,
    "playlistIndex": 63,
    "durationMin": 26,
    "durationLabel": "25:24",
    "estimated": false,
    "title": "Coin Change I Problem (Recursion Day-9)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 63,
    "playlistIndex": 65,
    "durationMin": 21,
    "durationLabel": "20:06",
    "estimated": false,
    "title": "Partition Equal Subset Sum Problem (Recursion Day-10)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 64,
    "playlistIndex": 64,
    "durationMin": 26,
    "durationLabel": "25:29",
    "estimated": false,
    "title": "Minimize the Difference Between Target and Chosen Elements (Recursion Day-11)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 65,
    "playlistIndex": 66,
    "durationMin": 24,
    "durationLabel": "23:38",
    "estimated": false,
    "title": "Jump Game Problem (Recursion Day-12)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 66,
    "playlistIndex": 67,
    "durationMin": 32,
    "durationLabel": "31:31",
    "estimated": false,
    "title": "Leetcode Triangle Problem (Recursion Day-13)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 67,
    "playlistIndex": 68,
    "durationMin": 20,
    "durationLabel": "19:25",
    "estimated": false,
    "title": "Subsequences with Sum K (Recursion Day-14)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 68,
    "playlistIndex": 69,
    "durationMin": 26,
    "durationLabel": "25:37",
    "estimated": false,
    "title": "Subsets 1 & Subsets II Problem (Recursion Day-15)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 69,
    "playlistIndex": 70,
    "durationMin": 40,
    "durationLabel": "39:39",
    "estimated": false,
    "title": "Combination Sum, all 3 variants (Recursion Day-16)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 70,
    "playlistIndex": 71,
    "durationMin": 25,
    "durationLabel": "24:57",
    "estimated": false,
    "title": "Permutations of String (Recursion Day-17)",
    "topicTag": "Recursion",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 71,
    "playlistIndex": 72,
    "durationMin": 60,
    "durationLabel": "59:46",
    "estimated": false,
    "title": "Intro to Backtracking (Recursion Day-18)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 72,
    "playlistIndex": 73,
    "durationMin": 26,
    "durationLabel": "25:30",
    "estimated": false,
    "title": "Phone Keypad Problem (Recursion Day-19)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 73,
    "playlistIndex": 74,
    "durationMin": 54,
    "durationLabel": "53:52",
    "estimated": false,
    "title": "N-Queen Problem (Recursion Day-20)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 74,
    "playlistIndex": 75,
    "durationMin": 46,
    "durationLabel": "45:19",
    "estimated": false,
    "title": "Sudoku Solver Problem (Recursion Day-21)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "recursion"
  },
  {
    "lectureNo": 75,
    "playlistIndex": 76,
    "durationMin": 64,
    "durationLabel": "1:03:26",
    "estimated": false,
    "title": "Merge Sort in 1 Video (Recursion Day-22)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "sorting"
  },
  {
    "lectureNo": 76,
    "playlistIndex": 77,
    "durationMin": 36,
    "durationLabel": "35:28",
    "estimated": false,
    "title": "Inversion Count in an Array (Recursion Day-23)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "sorting"
  },
  {
    "lectureNo": 77,
    "playlistIndex": 78,
    "durationMin": 42,
    "durationLabel": "41:40",
    "estimated": false,
    "title": "Quick Sort in 1 Video (Recursion Day-24)",
    "topicTag": "Backtracking",
    "track": "dsa",
    "quizTopic": "java-recursion",
    "a2zSection": "sorting"
  },
  {
    "lectureNo": 78,
    "playlistIndex": 79,
    "durationMin": 125,
    "durationLabel": "2:04:29",
    "estimated": false,
    "title": "Starting Linked List Series (Day-1)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 79,
    "playlistIndex": 80,
    "durationMin": 69,
    "durationLabel": "1:08:49",
    "estimated": false,
    "title": "All about Doubly Linked List (LL Day-2)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 80,
    "playlistIndex": 81,
    "durationMin": 88,
    "durationLabel": "1:27:38",
    "estimated": false,
    "title": "Circular Linked List (LL Day-3)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 81,
    "playlistIndex": 82,
    "durationMin": 28,
    "durationLabel": "27:43",
    "estimated": false,
    "title": "Reverse a Linked List (LL Day-4)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 82,
    "playlistIndex": 83,
    "durationMin": 14,
    "durationLabel": "13:40",
    "estimated": false,
    "title": "Middle Node of Linked List (LL Day-5)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 83,
    "playlistIndex": 84,
    "durationMin": 22,
    "durationLabel": "21:18",
    "estimated": false,
    "title": "Check Palindrome Linked List (LL Day-6)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 84,
    "playlistIndex": 85,
    "durationMin": 17,
    "durationLabel": "16:48",
    "estimated": false,
    "title": "Check Cycle in Linked List (LL Day-7)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 86,
    "playlistIndex": 86,
    "durationMin": 12,
    "durationLabel": "11:14",
    "estimated": false,
    "title": "Remove Duplicate Nodes from LL (LL Day-9)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 87,
    "playlistIndex": 87,
    "durationMin": 17,
    "durationLabel": "16:52",
    "estimated": false,
    "title": "Kth node from end of LL (LL Day-10)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 88,
    "playlistIndex": 88,
    "durationMin": 30,
    "durationLabel": "29:40",
    "estimated": false,
    "title": "Odd-Even Linked List (LL Day-11)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 89,
    "playlistIndex": 89,
    "durationMin": 25,
    "durationLabel": "24:19",
    "estimated": false,
    "title": "Merge Nodes in between Zeroes (LL Day-12)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 90,
    "playlistIndex": 90,
    "durationMin": 31,
    "durationLabel": "30:46",
    "estimated": false,
    "title": "Add 1 to LL (LL Day-13)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 91,
    "playlistIndex": 91,
    "durationMin": 26,
    "durationLabel": "25:04",
    "estimated": false,
    "title": "Intersection of 2 Linked List (LL Day-14)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 92,
    "playlistIndex": 92,
    "durationMin": 20,
    "durationLabel": "19:01",
    "estimated": false,
    "title": "Rotate Linked List (LL Day-15)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 93,
    "playlistIndex": 93,
    "durationMin": 27,
    "durationLabel": "26:06",
    "estimated": false,
    "title": "Sort LL of 0's, 1's and 2's (LL Day-16)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 94,
    "playlistIndex": 94,
    "durationMin": 17,
    "durationLabel": "16:35",
    "estimated": false,
    "title": "Swap Nodes in LL (LL Day-17)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 95,
    "playlistIndex": 95,
    "durationMin": 24,
    "durationLabel": "23:56",
    "estimated": false,
    "title": "Delete N Nodes After M Nodes (LL Day-18)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 96,
    "playlistIndex": 98,
    "durationMin": 14,
    "durationLabel": "13:41",
    "estimated": false,
    "title": "Add 2 numbers in Linked List (LL Day-19)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 97,
    "playlistIndex": 96,
    "durationMin": 30,
    "durationLabel": "29:27",
    "estimated": false,
    "title": "DETECT Starting Node of CYCLE in Linked List (LL Day-20)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 98,
    "playlistIndex": 97,
    "durationMin": 16,
    "durationLabel": "16:00",
    "estimated": false,
    "title": "Partition a Linked List (LL Day-22)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 99,
    "playlistIndex": 99,
    "durationMin": 26,
    "durationLabel": "25:11",
    "estimated": false,
    "title": "Split a LL into Parts (LL Day-22)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 100,
    "playlistIndex": 100,
    "durationMin": 20,
    "durationLabel": "19:12",
    "estimated": false,
    "title": "Reverse LL in Groups of K (LL Day-23)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 101,
    "playlistIndex": 101,
    "durationMin": 26,
    "durationLabel": "25:26",
    "estimated": false,
    "title": "Flatten a Multi-Level LL (LL Day-24)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 102,
    "playlistIndex": 102,
    "durationMin": 22,
    "durationLabel": "21:45",
    "estimated": false,
    "title": "Find Nodes between Critical Points (LL Day-25)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 103,
    "playlistIndex": 103,
    "durationMin": 25,
    "durationLabel": "24:01",
    "estimated": false,
    "title": "Double a Number in Linked List (LL Day-26)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 104,
    "playlistIndex": 104,
    "durationMin": 36,
    "durationLabel": "35:20",
    "estimated": false,
    "title": "Deep Copy a Linked List (LL Day-27)",
    "topicTag": "Linked List",
    "track": "dsa",
    "a2zSection": "linked-list"
  },
  {
    "lectureNo": 105,
    "playlistIndex": 105,
    "durationMin": 48,
    "durationLabel": "47:59",
    "estimated": false,
    "title": "Starting Stack Series (Day-1)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 106,
    "playlistIndex": 106,
    "durationMin": 76,
    "durationLabel": "1:15:33",
    "estimated": false,
    "title": "STACK warm-up Coding Problems (Day-2)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 107,
    "playlistIndex": 107,
    "durationMin": 15,
    "durationLabel": "14:28",
    "estimated": false,
    "title": "Check STACK is Sorted or Not (Stack Day-3)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 108,
    "playlistIndex": 108,
    "durationMin": 13,
    "durationLabel": "12:04",
    "estimated": false,
    "title": "Insert Element in a Sorted Stack (Stack Day-4)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 109,
    "playlistIndex": 109,
    "durationMin": 17,
    "durationLabel": "16:28",
    "estimated": false,
    "title": "Check String is VALID or NOT, Stack Problem (Stack Day-5)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 110,
    "playlistIndex": 110,
    "durationMin": 19,
    "durationLabel": "18:32",
    "estimated": false,
    "title": "Min Addition to make Parentheses Valid (Stack Day-6)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 111,
    "playlistIndex": 111,
    "durationMin": 30,
    "durationLabel": "29:50",
    "estimated": false,
    "title": "Minimum Bracket Reversal (Stack Day-7)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 112,
    "playlistIndex": 113,
    "durationMin": 39,
    "durationLabel": "38:10",
    "estimated": false,
    "title": "Longest Valid Parentheses (Stack Day-8)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 113,
    "playlistIndex": 112,
    "durationMin": 15,
    "durationLabel": "14:26",
    "estimated": false,
    "title": "Remove all Adjacent duplicates in String (Stack Day-9)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 114,
    "playlistIndex": 114,
    "durationMin": 19,
    "durationLabel": "18:50",
    "estimated": false,
    "title": "Simplify Path (Stack Day-10)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 115,
    "playlistIndex": 115,
    "durationMin": 31,
    "durationLabel": "30:30",
    "estimated": false,
    "title": "Decode String (Stack Day-11)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 116,
    "playlistIndex": 116,
    "durationMin": 30,
    "durationLabel": "29:21",
    "estimated": false,
    "title": "Monotonic Stack Pattern Problem (Stack Day-12)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 117,
    "playlistIndex": 117,
    "durationMin": 24,
    "durationLabel": "23:05",
    "estimated": false,
    "title": "Stock Span Problem (Stack Day-13)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 118,
    "playlistIndex": 118,
    "durationMin": 21,
    "durationLabel": "20:40",
    "estimated": false,
    "title": "Next Greater Node in Linked List (Stack Day-14)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 119,
    "playlistIndex": 119,
    "durationMin": 28,
    "durationLabel": "27:10",
    "estimated": false,
    "title": "Remove K Digits Problem (Stack Day-15)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 120,
    "playlistIndex": 120,
    "durationMin": 22,
    "durationLabel": "21:28",
    "estimated": false,
    "title": "Celebrity Problem (Stack Day-16)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 121,
    "playlistIndex": 121,
    "durationMin": 27,
    "durationLabel": "26:34",
    "estimated": false,
    "title": "Design Browser History (Stack Day-17)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 122,
    "playlistIndex": 122,
    "durationMin": 51,
    "durationLabel": "50:53",
    "estimated": false,
    "title": "N Stacks in an Array (Stack Day-18)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 123,
    "playlistIndex": 123,
    "durationMin": 31,
    "durationLabel": "30:22",
    "estimated": false,
    "title": "Asteroid Collision (Stack Day-19)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 124,
    "playlistIndex": 124,
    "durationMin": 36,
    "durationLabel": "35:59",
    "estimated": false,
    "title": "Next/Previous Smaller/Greater Element (Stack 20)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 125,
    "playlistIndex": 125,
    "durationMin": 26,
    "durationLabel": "25:16",
    "estimated": false,
    "title": "Largest area in a Histogram (Stack Day-21)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 126,
    "playlistIndex": 126,
    "durationMin": 14,
    "durationLabel": "13:17",
    "estimated": false,
    "title": "Maximal Rectangle (Stack Day-22)",
    "topicTag": "Stack",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 127,
    "playlistIndex": 127,
    "durationMin": 52,
    "durationLabel": "51:07",
    "estimated": false,
    "title": "Starting QUEUE Series (Complete JAVA Placement Course 2026)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 128,
    "playlistIndex": 128,
    "durationMin": 24,
    "durationLabel": "23:08",
    "estimated": false,
    "title": "Implement Stack using Queue (Queue Day-2)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 129,
    "playlistIndex": 129,
    "durationMin": 14,
    "durationLabel": "13:42",
    "estimated": false,
    "title": "Implement Queue using Stack (Queue Day-3)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 130,
    "playlistIndex": 130,
    "durationMin": 14,
    "durationLabel": "13:39",
    "estimated": false,
    "title": "Queue Reversal (Queue Day-4)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 131,
    "playlistIndex": 131,
    "durationMin": 12,
    "durationLabel": "11:03",
    "estimated": false,
    "title": "Reverse First K Queue (Queue Day-5)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 132,
    "playlistIndex": 132,
    "durationMin": 13,
    "durationLabel": "12:37",
    "estimated": false,
    "title": "Interleave QUEUE halves (Queue Day-6)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 133,
    "playlistIndex": 133,
    "durationMin": 19,
    "durationLabel": "18:40",
    "estimated": false,
    "title": "Recent Counter (Queue Day-7)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 134,
    "playlistIndex": 134,
    "durationMin": 33,
    "durationLabel": "32:04",
    "estimated": false,
    "title": "First Negative Integer in Window of Size K (Queue Day-8)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 135,
    "playlistIndex": 135,
    "durationMin": 21,
    "durationLabel": "20:25",
    "estimated": false,
    "title": "Sliding Window Maximum (Queue Day-9)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 136,
    "playlistIndex": 136,
    "durationMin": 24,
    "durationLabel": "23:37",
    "estimated": false,
    "title": "Sum of Max/Min in Window of Size K (Queue Day-10)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 137,
    "playlistIndex": 137,
    "durationMin": 16,
    "durationLabel": "15:33",
    "estimated": false,
    "title": "First Non-Repeating Character in a Stream (Queue Day-11)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 138,
    "playlistIndex": 138,
    "durationMin": 37,
    "durationLabel": "36:16",
    "estimated": false,
    "title": "Strokes/Steps by KNIGHT (Queue Day-12)",
    "topicTag": "Queue",
    "track": "dsa",
    "a2zSection": "stack-queues"
  },
  {
    "lectureNo": 139,
    "playlistIndex": 139,
    "durationMin": 43,
    "durationLabel": "42:04",
    "estimated": false,
    "title": "Introduction to Binary Trees (Tree Day-1)",
    "topicTag": "Binary Trees",
    "track": "dsa",
    "a2zSection": "binary-trees"
  },
  {
    "lectureNo": 140,
    "playlistIndex": 140,
    "durationMin": null,
    "durationLabel": "est. ~20m",
    "estimated": true,
    "title": "Level Order Traversal on Binary Tree (Tree Day-2)",
    "topicTag": "Binary Trees",
    "track": "dsa",
    "a2zSection": "binary-trees"
  },
  {
    "lectureNo": 141,
    "playlistIndex": 141,
    "durationMin": 41,
    "durationLabel": "40:20",
    "estimated": false,
    "title": "InOrder, Preorder, Postorder Traversal on Binary Tree (Tree Day-3)",
    "topicTag": "Binary Trees",
    "track": "dsa",
    "a2zSection": "binary-trees"
  }
],
};

export function getCodehelpLectureUrl(lecture: CodehelpLecture): string {
  if (lecture.videoId && /^[A-Za-z0-9_-]{11}$/.test(lecture.videoId)) {
    return `https://www.youtube.com/watch?v=${lecture.videoId}&list=${CODEHELP_PLAYLIST_ID}&index=${lecture.playlistIndex}`;
  }
  if (CODEHELP_JAVA_PLAYLIST.indexPatternVerified) {
    return `https://www.youtube.com/watch?list=${CODEHELP_PLAYLIST_ID}&index=${lecture.playlistIndex}`;
  }
  return CODEHELP_PLAYLIST_URL;
}

export function getCodehelpLectureByNo(lectureNo: number): CodehelpLecture | undefined {
  return CODEHELP_JAVA_PLAYLIST.lectures.find((l) => l.lectureNo === lectureNo);
}

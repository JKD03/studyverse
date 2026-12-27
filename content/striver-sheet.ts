import { problemsFor, type Difficulty, type ProblemDef } from "./types";

// Striver's A2Z DSA sheet (https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet), in its original
// order. Titles, levels and links only: statements stay on LeetCode and takeUforward.
//
// Row: [slug, title, level, link?]
//  - level "E" | "M" | "H" with a LeetCode slug: solved by logging that library problem.
//  - level without a link: a problem on takeUforward (library id `tuf-<slug>`).
//  - level "L": a lesson, ticked by hand; the link is its takeUforward article.
// Levels follow LeetCode where the problem is there, else Striver's Basic / Core / Pro.
export type SheetLevel = "E" | "M" | "H" | "L";
export type SheetRow = [slug: string, title: string, level: SheetLevel, link?: string];
/** Easy, medium and hard counts. */
export type Counts = [easy: number, medium: number, hard: number];

export interface SheetGroupDef {
  name: string;
  /** Library topic that this group's own problems belong to. */
  topic: string;
  rows: SheetRow[];
}

export interface SheetSectionDef {
  id: string;
  name: string;
  /** When the 12-week plan gets to it. */
  when: string;
  /** Solves needed at each level to complete the section; null = all bonus. */
  need: Counts | null;
  groups: SheetGroupDef[];
}

export const SHEET_URL = "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet";

export const sheetSections: SheetSectionDef[] = [
  {
    id: "beginner", name: "Beginner Warm-up", when: "Any time", need: null,
    groups: [
      { name: "Fundamentals of Programming", topic: "arrays-strings", rows: [
        ["breaking-the-myth", "Breaking The Myth", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/breaking-the-myth-dsa-is-language-independent"],
        ["programming-and-what-are-computers", "Programming and What Are Computers?", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/programming-and-computers"],
        ["how-to-think-like-a-programmer", "How to Think Like a Programmer", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/how-to-think-like-a-programmer"],
        ["flowcharts-and-pseudocode", "Flowcharts and Pseudocode", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/flowcharts-and-pseudocode"],
        ["flowchart-problem-solving", "Flowchart Problem-Solving", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/flowchart-problem-solving"],
        ["dry-runs-edge-cases-and-debugging", "Dry Runs, Edge Cases and Debugging", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/dry-runs-edge-cases-and-debugging"],
        ["programming-languages-and-choosing-a-path", "Programming Languages and Choosing a Path", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/programming-languages-and-choosing-a-path"],
      ] },
      { name: "Language Basics", topic: "arrays-strings", rows: [
        ["learn-cpp", "Learn C++", "L", "/blogs/programming-languages/cpp-tutorial-for-beginners"],
        ["learn-java", "Learn Java", "L", "/blogs/programming-languages/java-tutorial-for-beginners"],
        ["learn-python", "Learn Python", "L", "/blogs/programming-languages/python-tutorial-for-beginners"],
      ] },
      { name: "Logic Building (Patterns)", topic: "arrays-strings", rows: [
        ["easy-and-medium", "Easy and Medium", "L", "/blogs/data-structure-and-algorithm/dsa-learning-resources/patterns-logic-building-for-beginners-with-easy-and-medium-problems"],
        ["hard", "Hard", "L", "/blogs/data-structure-and-algorithm/dsa-learning-resources/patterns-logic-building-for-beginners-with-hard-problems"],
      ] },
      { name: "Patterns", topic: "arrays-strings", rows: [
        ["pattern-1", "Pattern 1", "E"],
        ["pattern-2", "Pattern 2", "E"],
        ["pattern-3", "Pattern 3", "E"],
        ["pattern-4", "Pattern 4", "E"],
        ["pattern-5", "Pattern 5", "E"],
        ["pattern-6", "Pattern 6", "E"],
        ["pattern-7", "Pattern 7", "E"],
        ["pattern-8", "Pattern 8", "E"],
        ["pattern-9", "Pattern 9", "E"],
        ["pattern-10", "Pattern 10", "E"],
        ["pattern-11", "Pattern 11", "E"],
        ["pattern-12", "Pattern 12", "E"],
        ["pattern-13", "Pattern 13", "E"],
        ["pattern-14", "Pattern 14", "E"],
        ["pattern-15", "Pattern 15", "E"],
        ["pattern-16", "Pattern 16", "E"],
        ["pattern-17", "Pattern 17", "E"],
        ["pattern-18", "Pattern 18", "E"],
        ["pattern-19", "Pattern 19", "E"],
        ["pattern-20", "Pattern 20", "M"],
        ["pattern-21", "Pattern 21", "M"],
        ["pattern-22", "Pattern 22", "M"],
      ] },
      { name: "Time Complexity", topic: "arrays-strings", rows: [
        ["theory-with-examples", "Theory with examples", "L", "/blogs/data-structure-and-algorithm/dsa-learning-resources/time-and-space-complexity-explained-with-examples"],
      ] },
      { name: "Standard Libraries & Collections", topic: "arrays-strings", rows: [
        ["stl", "STL", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/c-stl-for-beginners"],
        ["java-collections", "Java Collections", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/java-collections-framework-for-beginners-with-examples"],
        ["python-libraries-part-1", "Python Libraries Part 1", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/python-libraries-for-beginners-part-1"],
        ["python-libraries-part-2", "Python Libraries Part 2", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/python-libraries-for-beginners-part-2"],
      ] },
      { name: "Concept Basics", topic: "arrays-strings", rows: [
        ["basic-maths", "Basic Maths", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/basic-maths-for-programming-beginners"],
        ["basic-arrays-hashing-and-strings", "Basic Arrays", "L", "/blogs/data-structure-and-algorithm/arrays/array-basics"],
        ["basic-hashing", "Basic Hashing", "L", "/blogs/data-structure-and-algorithm/hashing/hashing-data-structures"],
        ["basic-string", "Basic String", "L", "/blogs/data-structure-and-algorithm/hashing/string-introduction-vowels-consonants-search-frequency-reverse-and-case-conversion"],
      ] },
      { name: "Basic Maths", topic: "math", rows: [
        ["count-all-digits-of-a-number", "Count all Digits of a Number", "E"],
        ["count-number-of-odd-digits-in-a-number", "Count number of odd digits in a number", "E"],
        ["reverse-a-number", "Reverse a number", "M", "reverse-integer"],
        ["palindrome-number", "Palindrome Number", "E", "palindrome-number"],
        ["return-the-largest-digit-in-a-number", "Return the Largest Digit in a Number", "E"],
        ["factorial-of-a-given-number-i", "Factorial of a given number", "E"],
        ["check-if-the-number-if-armstrong", "Check if the Number is Armstrong", "E", "armstrong-number"],
        ["check-for-perfect-number", "Check for Perfect Number", "E", "perfect-number"],
        ["check-for-prime-number", "Check for Prime Number", "M"],
        ["count-of-prime-numbers-till-n", "Count of Prime Numbers till N", "M", "count-primes"],
        ["gcd-of-two-numbers", "GCD of Two Numbers", "M"],
        ["lcm-of-two-numbers", "LCM of two numbers", "M"],
        ["divisors-of-a-number", "Divisors of a Number", "M"],
      ] },
      { name: "Basic Arrays", topic: "arrays-strings", rows: [
        ["sum-of-array-elements", "Sum of Array Elements", "E"],
        ["count-of-odd-numbers-in-array", "Count of odd numbers in Array", "E"],
        ["check-if-the-array-is-sorted-i", "Check if the Array is Sorted I", "E"],
        ["reverse-an-array", "Reverse an array", "E"],
      ] },
      { name: "Basic Hashing", topic: "hashing", rows: [
        ["highest-occurring-element-in-an-array", "Highest Occurring Element in an Array", "M"],
        ["second-highest-occurring-element", "Second Highest Occurring Element", "M"],
        ["sum-of-highest-and-lowest-frequency", "Sum of Highest and Lowest Frequency", "M"],
      ] },
      { name: "Basic Strings", topic: "arrays-strings", rows: [
        ["reverse-a-string-ii", "Reverse a String II", "E", "reverse-string"],
        ["palindrome-check", "Palindrome Check", "E", "valid-palindrome"],
        ["largest-odd-number-in-a-string", "Largest Odd Number in a String", "E", "largest-odd-number-in-string"],
        ["longest-common-prefix", "Longest Common Prefix", "E", "longest-common-prefix"],
        ["isomorphic-string", "Isomorphic Strings", "E", "isomorphic-strings"],
        ["rotate-string", "Rotate String", "E", "rotate-string"],
        ["valid-anagram", "Valid Anagram", "E", "valid-anagram"],
        ["sort-characters-by-frequency", "Sort Characters by Frequency", "M", "sort-characters-by-frequency"],
      ] },
      { name: "Basic Recursion", topic: "recursion", rows: [
        ["recursion-theory", "Recursion Theory", "L", "/blogs/data-structure-and-algorithm/recursion-and-backtracking/recursion-explained-basics-call-stack-and-examples"],
        ["recursion-concepts-with-parameters", "Recursion Concepts with Parameters", "L", "/blogs/data-structure-and-algorithm/recursion-and-backtracking/parameterized-recursion-explained-with-simple-examples"],
        ["sum-of-first-n-numbers", "Sum of First N Numbers", "E"],
        ["factorial-of-a-given-number-ii", "Factorial of a Given Number", "E"],
        ["sum-of-array-elements-ii", "Sum of Array Elements II", "E"],
        ["reverse-a-string-i", "Reverse a String I", "E", "reverse-string"],
        ["check-if-string-is-palindrome-or-not-", "Check if String is Palindrome or Not", "E", "valid-palindrome"],
        ["check-if-a-number-is-prime-or-not", "Check if a Number is Prime or Not", "M"],
        ["reverse-an-array-ii", "Reverse an array 2", "M"],
        ["check-if-the-array-is-sorted-ii", "Check if the Array is Sorted II", "E", "check-if-array-is-sorted-and-rotated"],
        ["sum-of-digits-in-a-given-number", "Sum of Digits in a Given Number", "E"],
        ["fibonacci-number", "Fibonacci Number", "E", "fibonacci-number"],
      ] },
    ],
  },
  {
    id: "sorting", name: "Sorting", when: "Week 8", need: [0, 5, 0],
    groups: [
      { name: "Algorithms", topic: "sorting", rows: [
        ["selection-sort", "Selection Sort", "M"],
        ["bubble-sort", "Bubble Sort", "M"],
        ["insertion-sorting", "Insertion Sorting", "M"],
        ["merge-sorting", "Merge Sorting", "M"],
        ["quick-sorting", "Quick Sorting", "M"],
        ["recursive-bubble-sort", "Recursive Bubble Sort", "M"],
        ["recursive-insertion-sort", "Recursive Insertion Sort", "M"],
      ] },
    ],
  },
  {
    id: "arrays", name: "Arrays", when: "Week 1", need: [4, 6, 1],
    groups: [
      { name: "Fundamentals", topic: "arrays-strings", rows: [
        ["linear-search", "Linear Search", "E"],
        ["largest-element", "Largest Element", "E"],
        ["second-largest-element", "Second Largest Element", "E"],
        ["maximum-consecutive-ones", "Maximum Consecutive Ones", "E", "max-consecutive-ones"],
        ["left-rotate-array-by-one", "Left Rotate Array by One", "M", "rotate-array"],
        ["left-rotate-array", "Left Rotate Array by K Places", "M", "rotate-array"],
      ] },
      { name: "Logic Building", topic: "arrays-strings", rows: [
        ["move-zeros-to-end", "Move Zeros to End", "E", "move-zeroes"],
        ["remove-duplicates-from-sorted-array", "Remove duplicates from sorted array", "E", "remove-duplicates-from-sorted-array"],
        ["find-missing-number", "Find missing number", "E", "missing-number"],
        ["union-of-two-sorted-arrays", "Union of two sorted arrays", "M"],
        ["intersection-of-two-sorted-arrays", "Intersection of two sorted arrays", "M"],
      ] },
      { name: "FAQs (Medium)", topic: "arrays-strings", rows: [
        ["majority-element-i", "Majority Element-I", "E", "majority-element"],
        ["leaders-in-an-array", "Leaders in an Array", "M", "buildings-with-an-ocean-view"],
        ["rearrange-array-elements-by-sign", "Rearrange array elements by sign", "M", "rearrange-array-elements-by-sign"],
        ["print-the-matrix-in-spiral-manner", "Print the matrix in spiral manner", "M", "spiral-matrix"],
        ["pascals-triangle-i", "Pascal's Triangle I", "E", "pascals-triangle"],
        ["pascals-triangle-ii", "Pascal's Triangle II", "E", "pascals-triangle-ii"],
        ["pascals-triangle-iii", "Pascal's Triangle III", "M"],
        ["rotate-matrix-by-90-degrees", "Rotate matrix by 90 degrees", "M", "rotate-image"],
        ["set-matrix-zeroes", "Set Matrix Zeroes", "M", "set-matrix-zeroes"],
        ["two-sum", "Two Sum", "E", "two-sum"],
        ["3-sum", "3 Sum", "M", "3sum"],
        ["4-sum", "4 Sum", "M", "4sum"],
        ["sort-an-array-of-0's-1's-and-2's", "Sort an array of 0's 1's and 2's", "M", "sort-colors"],
        ["kadane's-algorithm", "Kadane's Algorithm", "M", "maximum-subarray"],
        ["next-permutation", "Next Permutation", "M", "next-permutation"],
      ] },
      { name: "FAQs (Hard)", topic: "arrays-strings", rows: [
        ["majority-element-ii", "Majority Element-II", "M", "majority-element-ii"],
        ["find-the-repeating-and-missing-number", "Find the repeating and missing number", "M"],
        ["count-inversions", "Count Inversions", "H"],
        ["reverse-pairs", "Reverse Pairs", "H", "reverse-pairs"],
        ["maximum-product-subarray-in-an-array", "Maximum Product Subarray in an Array", "M", "maximum-product-subarray"],
        ["merge-two-sorted-arrays-without-extra-space", "Merge two sorted arrays without extra space", "E", "merge-sorted-array"],
      ] },
    ],
  },
  {
    id: "hashing", name: "Hashing", when: "Week 1", need: [0, 3, 1],
    groups: [
      { name: "Theory", topic: "hashing", rows: [
        ["basic-hashing", "Basic Hashing", "L", "/blogs/data-structure-and-algorithm/hashing/hashing-data-structures"],
      ] },
      { name: "FAQs", topic: "hashing", rows: [
        ["longest-consecutive-sequence-in-an-array", "Longest Consecutive Sequence in an Array", "M", "longest-consecutive-sequence"],
        ["longest-subarray-with-sum-k", "Longest subarray with sum K", "M", "maximum-size-subarray-sum-equals-k"],
        ["largest-subarray-with-sum-0", "Largest Subarray with Sum 0", "M", "maximum-size-subarray-sum-equals-k"],
        ["count-subarrays-with-given-sum", "Count subarrays with given sum", "M", "subarray-sum-equals-k"],
        ["count-subarrays-with-given-xor-k", "Count subarrays with given xor K", "H"],
      ] },
    ],
  },
  {
    id: "binary-search", name: "Binary Search", when: "Week 2", need: [2, 5, 1],
    groups: [
      { name: "Fundamentals", topic: "binary-search", rows: [
        ["search-x-in-sorted-array", "Search X in sorted array", "E", "binary-search"],
        ["lower-bound-", "Lower Bound", "M"],
        ["upper-bound", "Upper Bound", "M"],
      ] },
      { name: "Logic Building", topic: "binary-search", rows: [
        ["search-insert-position", "Search insert position", "E", "search-insert-position"],
        ["floor-and-ceil-in-sorted-array", "Floor and Ceil in Sorted Array", "M"],
        ["first-and-last-occurrence", "First and last occurrence", "M", "find-first-and-last-position-of-element-in-sorted-array"],
        ["search-in-rotated-sorted-array-i", "Search in rotated sorted array-I", "M", "search-in-rotated-sorted-array"],
        ["search-in-rotated-sorted-array-2", "Search in rotated sorted array-II", "M", "search-in-rotated-sorted-array-ii"],
        ["find-minimum-in-rotated-sorted-array", "Find minimum in Rotated Sorted Array", "M", "find-minimum-in-rotated-sorted-array"],
        ["find-out-how-many-times-the-array-is-rotated", "Find out how many times the array is rotated", "M"],
        ["single-element-in-sorted-array", "Single element in sorted array", "M", "single-element-in-a-sorted-array"],
        ["count-occurrences-in-a-sorted-array", "Count Occurrences in a Sorted Array", "M"],
      ] },
      { name: "On answers", topic: "search-on-answer", rows: [
        ["find-square-root-of-a-number", "Find square root of a number", "E", "sqrtx"],
        ["find-nth-root-of-a-number", "Find Nth root of a number", "M"],
        ["find-the-smallest-divisor", "Find the smallest divisor", "M", "find-the-smallest-divisor-given-a-threshold"],
        ["koko-eating-bananas", "Koko eating bananas", "M", "koko-eating-bananas"],
        ["minimum-days-to-make-m-bouquets", "Minimum days to make M bouquets", "M", "minimum-number-of-days-to-make-m-bouquets"],
        ["capacity-to-ship-packages-within-d-days", "Capacity to Ship Packages Within D Days", "M", "capacity-to-ship-packages-within-d-days"],
        ["kth-missing-positive-number", "Kth Missing Positive Number", "E", "kth-missing-positive-number"],
        ["painters-partition", "Painter's Partition", "H", "split-array-largest-sum"],
      ] },
      { name: "FAQs", topic: "binary-search", rows: [
        ["aggressive-cows", "Aggressive Cows", "H"],
        ["book-allocation-problem", "Book Allocation Problem", "H", "split-array-largest-sum"],
        ["find-peak-element", "Find peak element", "M", "find-peak-element"],
        ["median-of-2-sorted-arrays", "Median of 2 sorted arrays", "H", "median-of-two-sorted-arrays"],
        ["kth-element-of-2-sorted-arrays", "Kth element of 2 sorted arrays", "H"],
        ["minimise-max-distance-to-gas-stations", "Minimize Max Distance to Gas Station", "H", "minimize-max-distance-to-gas-station"],
        ["split-array---largest-sum", "Split array - largest sum", "H", "split-array-largest-sum"],
      ] },
      { name: "2D Arrays", topic: "binary-search", rows: [
        ["find-row-with-maximum-1's", "Find row with maximum 1's", "M"],
        ["search-in-a-2d-matrix", "Search in a 2D Matrix", "M", "search-a-2d-matrix"],
        ["search-in-2d-matrix-ii", "Search in 2D matrix - II", "M", "search-a-2d-matrix-ii"],
        ["find-peak-element-ii", "Find Peak Element - II", "M", "find-a-peak-element-ii"],
        ["matrix-median", "Matrix Median", "M", "median-of-a-row-wise-sorted-matrix"],
      ] },
    ],
  },
  {
    id: "strings", name: "Strings", when: "Week 8", need: [2, 2, 0],
    groups: [
      { name: "Parentheses", topic: "arrays-strings", rows: [
        ["remove-outermost-parentheses", "Remove Outermost Parentheses", "E", "remove-outermost-parentheses"],
        ["maximum-nesting-depth-of-the-parentheses", "Maximum Nesting Depth of the Parentheses", "E", "maximum-nesting-depth-of-the-parentheses"],
      ] },
      { name: "String Conversions", topic: "arrays-strings", rows: [
        ["roman-to-integer", "Roman to Integer", "E", "roman-to-integer"],
        ["string-to-integer-atoi", "String to Integer (atoi)", "M", "string-to-integer-atoi"],
      ] },
      { name: "Substring Problems", topic: "arrays-strings", rows: [
        ["count-number-of-substring", "Count Number of Substrings", "H"],
        ["longest-palindromic-substring", "Longest Palindromic Substring", "M", "longest-palindromic-substring"],
        ["sum-of-beauty-of-all-substrings", "Sum of Beauty of All Substrings", "M", "sum-of-beauty-of-all-substrings"],
      ] },
    ],
  },
  {
    id: "recursion", name: "Recursion", when: "Week 6", need: [0, 6, 1],
    groups: [
      { name: "Implementation Problems", topic: "backtracking", rows: [
        ["pow(x,n)", "Pow(x,n)", "M", "powx-n"],
        ["generate-parentheses", "Generate Parentheses", "M", "generate-parentheses"],
        ["power-set", "Power Set", "M", "subsets"],
        ["count-good-numbers", "Count Good Numbers", "M", "count-good-numbers"],
        ["reverse-a-stack", "Reverse a Stack", "M"],
      ] },
      { name: "Subsequence Pattern Problems", topic: "backtracking", rows: [
        ["learn-all-patterns-of-subsequences", "Learn All Patterns of Subsequences (Theory)", "L", "/blogs/data-structure-and-algorithm/dsa-learning-resources/learn-all-patterns-of-subsequences"],
        ["check-if-there-exists-a-subsequence-with-sum-k", "Check if there exists a subsequence with sum K", "M"],
        ["count-all-subsequences-with-sum-k", "Count all subsequences with sum K", "M"],
        ["generate-binary-strings-without-consecutive-1s", "Generate Binary Strings Without Consecutive 1s", "M"],
      ] },
      { name: "FAQs (Medium)", topic: "backtracking", rows: [
        ["combination-sum", "Combination Sum", "M", "combination-sum"],
        ["combination-sum-ii", "Combination Sum II", "M", "combination-sum-ii"],
        ["subsets-i", "Subsets I", "M", "subsets"],
        ["subsets-ii", "Subsets II", "M", "subsets-ii"],
        ["combination-sum-iii", "Combination Sum III", "M", "combination-sum-iii"],
      ] },
      { name: "Hard", topic: "backtracking", rows: [
        ["letter-combinations-of-a-phone-number", "Letter Combinations of a Phone Number", "M", "letter-combinations-of-a-phone-number"],
      ] },
      { name: "FAQs (Hard)", topic: "backtracking", rows: [
        ["palindrome-partitioning", "Palindrome partitioning", "M", "palindrome-partitioning"],
        ["word-search", "Word Search", "M", "word-search"],
        ["n-queen", "N Queen", "H", "n-queens"],
        ["rat-in-a-maze", "Rat in a Maze", "H"],
        ["m-coloring-problem", "M Coloring Problem", "H"],
        ["sudoko-solver", "Sudoku Solver", "H", "sudoku-solver"],
        ["expression-add-operators", "Expression Add Operators", "H", "expression-add-operators"],
      ] },
    ],
  },
  {
    id: "linked-list", name: "Linked List", when: "Week 3", need: [3, 6, 1],
    groups: [
      { name: "Fundamentals (singly linked)", topic: "linked-lists", rows: [
        ["introduction-to-singly-linkedlist", "Introduction to Singly LinkedList", "L", "/blogs/data-structure-and-algorithm/linked-lists/singly-linked-list"],
        ["traversal-in-linked-list", "Traversal in Linked List", "E"],
        ["deletion-in-linked-list", "Deletion in Linked List", "L"],
        ["insertion-in-linked-list", "Insertion in Linked List", "L"],
        ["deletion-of-the-head-of-ll", "Deletion of the head of LL", "M"],
        ["deletion-of-the-tail-of-ll", "Deletion of the tail of Linked List", "M"],
        ["deletion-of-the-kth-element-of-ll", "Deletion of the Kth element of Linked List", "M"],
        ["delete-the-element-with-value-x", "Delete the element with value X", "M"],
        ["insertion-at-the-head-of-ll", "Insertion at the head of Linked List", "M"],
        ["insertion-at-the-tail-of-ll", "Insertion at the tail of Linked List", "M"],
        ["insertion-at-the-kth-position-of-ll", "Insertion at the Kth position of Linked List", "M"],
        ["insertion-before-the-value-x-in-ll", "Insertion before the value X in Linked List", "M"],
        ["find-the-length-of-the-linked-list", "Find the length of the Linked List", "E"],
        ["search-in-linked-list", "Search in Linked List", "M"],
      ] },
      { name: "Fundamentals (doubly linked)", topic: "linked-lists", rows: [
        ["introduction-to-doubly-ll", "Introduction to Doubly LL", "L", "/blogs/data-structure-and-algorithm/linked-lists/doubly-linked-list"],
        ["deletion-in-doubly-ll", "Deletion in Doubly LL", "L"],
        ["insertion-in-dll", "Insertion in DLL", "L"],
        ["convert-array-to-dll", "Convert Array to Doubly Linked List", "M"],
        ["delete-tail-of-dll", "Delete Tail of Doubly Linked List", "M"],
        ["delete-kth-element-of-dll", "Delete Kth Element of Doubly Linked List", "M"],
        ["removing-given-node-in-dll", "Removing given node in Doubly Linked List", "M"],
        ["insert-node-before-head-in-dll", "Insert node before head in Doubly Linked List", "M"],
        ["insert-node-before-tail-in-dll", "Insert node before tail in Doubly Linked List", "M"],
        ["insert-node-before-kth-node-in-dll", "Insert node before (kth node) in Doubly Linked List", "M"],
        ["insert-before-given-node-in-dll", "Insert before given node in Doubly Linked List", "M"],
        ["delete-head-of-dll", "Delete head of Doubly Linked List", "M"],
        ["reverse-a-doubly-linked-list", "Reverse a Doubly Linked List", "E", "reverse-linked-list"],
      ] },
      { name: "Logic Building", topic: "linked-lists", rows: [
        ["add-two-numbers-in-ll", "Add two numbers in Linked List", "M", "add-two-numbers"],
        ["segregate-odd-and-even-nodes-in-ll", "Segregate odd and even nodes in Linked List", "M", "odd-even-linked-list"],
        ["sort-a-ll-of-0's-1's-and-2's", "Sort a Linked List of 0's 1's and 2's", "M"],
        ["remove-nth-node-from-the-back-of-the-ll", "Remove Nth node from the back of the LL", "M", "remove-nth-node-from-end-of-list"],
        ["reverse-a-ll", "Reverse a LL", "E", "reverse-linked-list"],
      ] },
      { name: "FAQs (Medium)", topic: "linked-lists", rows: [
        ["add-one-to-a-number-represented-by-ll", "Add one to a number represented by LL", "M", "plus-one-linked-list"],
        ["find-middle-of-linked-list", "Find Middle of Linked List", "E", "middle-of-the-linked-list"],
        ["delete-the-middle-node-in-ll", "Delete the middle node in LL", "M", "delete-the-middle-node-of-a-linked-list"],
        ["check-if-ll-is-palindrome-or-not", "Check if LL is palindrome or not", "E", "palindrome-linked-list"],
        ["find-the-intersection-point-of-y-ll", "Find the intersection point of Y LL", "E", "intersection-of-two-linked-lists"],
        ["detect-a-loop-in-ll", "Detect a loop in LL", "E", "linked-list-cycle"],
        ["find-the-starting-point-in-ll", "Find the starting point in LL", "M", "linked-list-cycle-ii"],
        ["length-of-loop-in-ll", "Length of loop in LL", "M"],
      ] },
      { name: "FAQs (Hard)", topic: "linked-lists", rows: [
        ["reverse-ll-in-group-of-given-size-k", "Reverse LL in group of given size K", "H", "reverse-nodes-in-k-group"],
        ["rotate-a-ll", "Rotate a LL", "M", "rotate-list"],
        ["merge-sorted-lists-", "Merge two Sorted Lists", "E", "merge-two-sorted-lists"],
        ["flattening-of-ll", "Flattening of LL", "H"],
        ["sort-ll", "Sort LL", "M", "sort-list"],
        ["clone-a-ll-with-random-and-next-pointer", "Clone a LL with random and next pointer", "M", "copy-list-with-random-pointer"],
      ] },
      { name: "FAQs (DLL)", topic: "linked-lists", rows: [
        ["delete-all-occurrences-of-a-key-in-dll", "Delete all occurrences of a key in DLL", "M"],
        ["remove-duplicated-from-sorted-dll", "Remove duplicates from sorted DLL", "M"],
        ["find-pairs-with-given-sum-in-doubly-linked-list", "Find Pairs with Given Sum in Doubly Linked List", "M"],
      ] },
    ],
  },
  {
    id: "bit-manipulation", name: "Bit Manipulation", when: "Week 7", need: [3, 1, 0],
    groups: [
      { name: "Theory", topic: "bit-manipulation", rows: [
        ["introduction-to-bits-and-tricks", "Introduction to Bits and Tricks", "L", "/blogs/data-structure-and-algorithm/programming-fundamentals/bit-basics-and-operators"],
      ] },
      { name: "Bit Fundamentals", topic: "bit-manipulation", rows: [
        ["check-if-the-i-th-bit-is-set-or-not", "Check if the i-th bit is Set or Not", "E"],
        ["check-if-a-number-is-odd-or-not", "Check if a Number is Odd or Not", "E"],
        ["check-if-a-number-is-power-of-2-or-not", "Check if a Number is Power of 2 or Not", "E", "power-of-two"],
        ["count-the-number-of-set-bits", "Count the Number of Set Bits", "E", "number-of-1-bits"],
        ["set-the-rightmost-unset-bit", "Set the Rightmost Unset Bit", "E"],
        ["swap-two-numbers", "Swap Two Numbers", "E"],
      ] },
      { name: "Problems", topic: "bit-manipulation", rows: [
        ["minimum-bit-flips-to-convert-number", "Minimum Bit Flips to Convert Number", "E", "minimum-bit-flips-to-convert-number"],
        ["single-number---i", "Single Number - I", "E", "single-number"],
        ["single-number---ii", "Single Number - II", "M", "single-number-ii"],
        ["single-number---iii", "Single Number - III", "M", "single-number-iii"],
        ["divide-two-numbers-without-multiplication-and-division", "Divide two numbers without multiplication and division", "M", "divide-two-integers"],
        ["power-set-bit-manipulation", "Power Set Bit Manipulation", "M", "subsets"],
        ["xor-of-numbers-in-a-given-range", "XOR of numbers in a given range", "M"],
      ] },
    ],
  },
  {
    id: "greedy", name: "Greedy", when: "Week 7", need: [2, 3, 1],
    groups: [
      { name: "Easy", topic: "greedy", rows: [
        ["assign-cookies", "Assign Cookies", "E", "assign-cookies"],
        ["lemonade-change", "Lemonade Change", "E", "lemonade-change"],
        ["fractional-knapsack", "Fractional Knapsack", "M"],
        ["jump-game---i", "Jump Game - I", "M", "jump-game"],
      ] },
      { name: "Scheduling and Interval Problems", topic: "greedy", rows: [
        ["shortest-job-first", "Shortest Job First", "M"],
        ["job-sequencing-problem", "Job sequencing Problem", "M"],
        ["n-meetings-in-one-room", "N meetings in one room", "M"],
        ["non-overlapping-intervals", "Non-overlapping Intervals", "M", "non-overlapping-intervals"],
        ["insert-interval", "Insert Interval", "M", "insert-interval"],
        ["merge-intervals", "Merge Intervals", "M", "merge-intervals"],
        ["minimum-number-of-platforms-required-for-a-railway", "Minimum number of platforms required for a railway", "M", "divide-intervals-into-minimum-number-of-groups"],
      ] },
      { name: "Hard", topic: "greedy", rows: [
        ["valid-paranthesis-checker", "Valid Parenthesis Checker", "M", "valid-parenthesis-string"],
        ["candy", "Candy", "H", "candy"],
        ["jump-game-ii", "Jump Game II", "M", "jump-game-ii"],
      ] },
    ],
  },
  {
    id: "sliding-window", name: "Sliding Window & Two Pointers", when: "Week 2", need: [0, 6, 2],
    groups: [
      { name: "Pattern and Template", topic: "sliding-window", rows: [
        ["theory", "Theory", "L", "/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model"],
      ] },
      { name: "Constant Window", topic: "sliding-window", rows: [
        ["maximum-points-you-can-obtain-from-cards-", "Maximum Points You Can Obtain from Cards", "M", "maximum-points-you-can-obtain-from-cards"],
      ] },
      { name: "Longest and Smallest Window Problems", topic: "sliding-window", rows: [
        ["longest-substring-without-repeating-characters", "Longest Substring Without Repeating Characters", "M", "longest-substring-without-repeating-characters"],
        ["max-consecutive-ones-iii", "Max Consecutive Ones III", "M", "max-consecutive-ones-iii"],
        ["fruit-into-baskets", "Fruit Into Baskets", "M", "fruit-into-baskets"],
        ["longest-substring-with-at-most-k-distinct-characters", "Longest Substring With At Most K Distinct Characters", "M", "longest-substring-with-at-most-k-distinct-characters"],
        ["longest-repeating-character-replacement", "Longest Repeating Character Replacement", "M", "longest-repeating-character-replacement"],
        ["minimum-window-substring-", "Minimum Window Substring", "H", "minimum-window-substring"],
        ["minimum-window-subsequence", "Minimum Window Subsequence", "H", "minimum-window-subsequence"],
      ] },
      { name: "Counting Subarrays / Substrings Problems", topic: "sliding-window", rows: [
        ["number-of-substrings-containing-all-three-characters", "Number of Substrings Containing All Three Characters", "M", "number-of-substrings-containing-all-three-characters"],
        ["binary-subarrays-with-sum", "Binary Subarrays With Sum", "M", "binary-subarrays-with-sum"],
        ["count-number-of-nice-subarrays", "Count number of Nice subarrays", "M", "count-number-of-nice-subarrays"],
        ["subarrays-with-k-different-integers", "Subarrays with K Different Integers", "H", "subarrays-with-k-different-integers"],
      ] },
    ],
  },
  {
    id: "stacks-queues", name: "Stacks & Queues", when: "Week 2", need: [2, 3, 1],
    groups: [
      { name: "Implementation", topic: "stacks-queues", rows: [
        ["implementation-using-different-ds", "Implementation using different DS", "L"],
        ["implement-stack-using-arrays", "Implement Stack using Arrays", "M"],
        ["implement-queue-using-arrays", "Implement Queue using Arrays", "M"],
        ["implement-stack-using-queue", "Implement Stack using Queue", "E", "implement-stack-using-queues"],
        ["implement-queue-using-stack", "Implement Queue using Stack", "E", "implement-queue-using-stacks"],
        ["implement-stack-using-linkedlist", "Implement stack using Linkedlist", "M"],
        ["implement-queue-using-linkedlist", "Implement queue using Linkedlist", "M"],
        ["balanced-paranthesis", "Balanced Parentheses", "E", "valid-parentheses"],
      ] },
      { name: "Prefix, Infix and Postfix Conversions", topic: "stacks-queues", rows: [
        ["infix-to-postfix-conversion", "Infix to Postfix Conversion", "M"],
        ["infix-to-prefix-conversion", "Infix to Prefix Conversion", "M"],
        ["prefix-to-infix-conversion", "Prefix to Infix Conversion", "M"],
        ["prefix-to-postfix-conversion", "Prefix to Postfix Conversion", "M"],
        ["postfix-to-infix-conversion", "Postfix to Infix Conversion", "M"],
        ["postfix-to-prefix-conversion", "Postfix to Prefix Conversion", "M"],
      ] },
      { name: "Monotonic Stack", topic: "monotonic", rows: [
        ["next-greater-element", "Next Greater Element", "E", "next-greater-element-i"],
        ["next-greater-element---2", "Next Greater Element - 2", "M", "next-greater-element-ii"],
        ["asteroid-collision", "Asteroid Collision", "M", "asteroid-collision"],
        ["sum-of-subarray-minimums", "Sum of Subarray Minimums", "M", "sum-of-subarray-minimums"],
        ["sum-of-subarray-ranges", "Sum of Subarray Ranges", "M", "sum-of-subarray-ranges"],
        ["remove-k-digits", "Remove K Digits", "M", "remove-k-digits"],
        ["next-smaller-element", "Next Smaller Element", "M"],
      ] },
      { name: "FAQs", topic: "stacks-queues", rows: [
        ["implement-min-stack", "Implement Min Stack", "M", "min-stack"],
        ["sliding-window-maximum", "Sliding Window Maximum", "H", "sliding-window-maximum"],
        ["trapping-rainwater", "Trapping Rainwater", "H", "trapping-rain-water"],
        ["largest-rectangle-in-a-histogram", "Largest rectangle in a histogram", "H", "largest-rectangle-in-histogram"],
        ["maximum-rectangles", "Maximum Rectangles", "H", "maximal-rectangle"],
        ["stock-span-problem", "Stock span problem", "M", "online-stock-span"],
        ["celebrity-problem", "Celebrity Problem", "M", "find-the-celebrity"],
        ["lru-cache", "LRU Cache", "M", "lru-cache"],
        ["lfu-cache", "LFU Cache", "H", "lfu-cache"],
        ["number-of-greater-elements-to-the-right", "Number of Greater Elements to the Right", "M"],
      ] },
    ],
  },
  {
    id: "binary-trees", name: "Binary Trees", when: "Week 3", need: [3, 4, 1],
    groups: [
      { name: "Theory/Traversals", topic: "trees", rows: [
        ["introduction-", "Introduction", "L", "/blogs/data-structure-and-algorithm/trees/binary-tree-data-structure"],
        ["inorder-traversal", "Inorder Traversal", "E", "binary-tree-inorder-traversal"],
        ["preorder-traversal", "Preorder Traversal", "E", "binary-tree-preorder-traversal"],
        ["postorder-traversal", "Postorder Traversal", "E", "binary-tree-postorder-traversal"],
        ["level-order-traversal", "Level Order Traversal", "M", "binary-tree-level-order-traversal"],
        ["pre,-post,-inorder-in-one-traversal", "Pre, Post, Inorder in one traversal", "M"],
      ] },
      { name: "Medium Problems", topic: "trees", rows: [
        ["maximum-depth-in-bt", "Maximum Depth in BT", "E", "maximum-depth-of-binary-tree"],
        ["check-if-two-trees-are-identical-or-not", "Check if two trees are identical or not", "E", "same-tree"],
        ["check-for-balanced-binary-tree", "Check for balanced binary tree", "E", "balanced-binary-tree"],
        ["diameter-of-binary-tree", "Diameter of Binary Tree", "E", "diameter-of-binary-tree"],
        ["maximum-path-sum-", "Maximum path sum", "H", "binary-tree-maximum-path-sum"],
        ["check-for-symmetrical-bts", "Check for symmetrical BTs", "E", "symmetric-tree"],
        ["children-sum-property-in-binary-tree", "Children Sum Property in Binary Tree", "M"],
      ] },
      { name: "FAQs", topic: "trees", rows: [
        ["zig-zag-or-spiral-traversal", "Zig Zag or Spiral Traversal", "M", "binary-tree-zigzag-level-order-traversal"],
        ["boundary-traversal", "Boundary Traversal", "M", "boundary-of-binary-tree"],
        ["vertical-order-traversal", "Vertical Order Traversal", "H", "vertical-order-traversal-of-a-binary-tree"],
        ["top-view-of-bt", "Top View of BT", "M"],
        ["bottom-view-of-bt", "Bottom view of BT", "M"],
        ["right-left-view-of-bt", "Right/Left View of BT", "M", "binary-tree-right-side-view"],
        ["print-root-to-leaf-path-in-bt", "Print root to leaf path in BT", "M"],
        ["lca-in-bt", "Lowest Common Ancestor in BT", "M", "lowest-common-ancestor-of-a-binary-tree"],
        ["maximum-width-of-bt", "Maximum Width of BT", "M", "maximum-width-of-binary-tree"],
        ["print-all-nodes-at-a-distance-of-k-in-bt", "Print all nodes at a distance of K in BT", "M", "all-nodes-distance-k-in-binary-tree"],
        ["minimum-time-taken-to-burn-the-bt-from-a-given-node", "Minimum time taken to burn the BT from a given Node", "H"],
        ["count-total-nodes-in-a-complete-bt", "Count total nodes in a complete BT", "M", "count-complete-tree-nodes"],
        ["flatten-binary-tree-to-linked-list", "Flatten Binary Tree to Linked List", "M", "flatten-binary-tree-to-linked-list"],
      ] },
      { name: "Construction Problems", topic: "trees", rows: [
        ["requirements-needed-to-construct-a-unique-bt", "Requirements needed to construct a unique BT", "M"],
        ["construct-a-bt-from-preorder-and-inorder", "Construct a BT from Preorder and Inorder", "M", "construct-binary-tree-from-preorder-and-inorder-traversal"],
        ["construct-a-bt-from-postorder-and-inorder", "Construct a BT from Postorder and Inorder", "M", "construct-binary-tree-from-inorder-and-postorder-traversal"],
        ["serialize-and-de-serialize-bt", "Serialize and De-serialize BT", "H", "serialize-and-deserialize-binary-tree"],
      ] },
      { name: "Traversal in Constant Space", topic: "trees", rows: [
        ["morris-inorder-traversal-", "Morris Inorder Traversal", "E", "binary-tree-inorder-traversal"],
        ["morris-preorder-traversal-", "Morris Preorder Traversal", "E", "binary-tree-preorder-traversal"],
      ] },
    ],
  },
  {
    id: "bst", name: "Binary Search Trees", when: "Week 3", need: [1, 3, 0],
    groups: [
      { name: "Theory and Basics", topic: "bst", rows: [
        ["introduction-to-bst", "Introduction to BST", "L", "/blogs/data-structure-and-algorithm/binary-search-trees/binary-search-tree"],
        ["search-in-bst", "Search in BST", "E", "search-in-a-binary-search-tree"],
        ["floor-and-ceil-in-a-bst", "Floor and Ceil in a BST", "M"],
        ["minimum-and-maximum-in-bst", "Minimum and Maximum in BST", "E"],
      ] },
      { name: "Medium", topic: "bst", rows: [
        ["insert-a-given-node-in-bst", "Insert a given node in BST", "M", "insert-into-a-binary-search-tree"],
        ["delete-a-node-in-bst", "Delete a node in BST", "M", "delete-node-in-a-bst"],
        ["kth-smallest-and-largest-element-in-bst", "Kth Smallest and Largest element in BST", "M", "kth-smallest-element-in-a-bst"],
        ["check-if-a-tree-is-a-bst-or-not", "Check if a tree is a BST or not", "M", "validate-binary-search-tree"],
        ["lca-in-bst", "LCA in BST", "M", "lowest-common-ancestor-of-a-binary-search-tree"],
        ["construct-a-bst-from-a-preorder-traversal", "Construct a BST from a preorder traversal", "M", "construct-binary-search-tree-from-preorder-traversal"],
        ["inorder-successor-and-predecessor-in-bst", "Inorder successor and predecessor in BST", "M", "inorder-successor-in-bst"],
      ] },
      { name: "FAQs", topic: "bst", rows: [
        ["bst-iterator", "BST iterator", "M", "binary-search-tree-iterator"],
        ["two-sum-in-bst", "Two sum in BST", "E", "two-sum-iv-input-is-a-bst"],
        ["correct-bst-with-two-nodes-swapped", "Correct BST with two nodes swapped", "M", "recover-binary-search-tree"],
        ["largest-bst-in-binary-tree", "Largest BST in Binary Tree", "M", "largest-bst-subtree"],
      ] },
    ],
  },
  {
    id: "heaps", name: "Heaps", when: "Week 3", need: [1, 4, 1],
    groups: [
      { name: "Theory and Implementation", topic: "heaps", rows: [
        ["heaps-theory", "Heaps (Theory Video)", "L", "/blogs/data-structure-and-algorithm/heaps-and-priority-queues/introduction-to-heap"],
        ["heapify-algorithm", "Heapify Algorithm", "M"],
        ["build-heap-from-a-given-array", "Build heap from a given Array", "M"],
        ["implement-min-heap", "Implement Min Heap", "M"],
        ["implement-max-heap", "Implement Max Heap", "M"],
        ["check-if-an-array-represents-a-min-heap-", "Check if an array represents a min heap", "M"],
        ["convert-min-heap-to-max-heap", "Convert Min Heap to Max Heap", "M"],
        ["heap-sort", "Heap Sort", "H"],
        ["k-th-largest-element-in-an-array", "K-th Largest element in an array", "M", "kth-largest-element-in-an-array"],
      ] },
      { name: "FAQs", topic: "heaps", rows: [
        ["kth-largest-element-in-a-stream-of-running-integers", "Kth largest element in a stream of running integers", "E", "kth-largest-element-in-a-stream"],
        ["sort-a-k-sorted-array", "Sort a K-Sorted Array", "M"],
        ["merge-k-sorted-lists", "Merge K sorted Lists", "H", "merge-k-sorted-lists"],
        ["replace-elements-by-their-rank", "Replace Elements by Their Rank", "E", "rank-transform-of-an-array"],
        ["task-scheduler", "Task Scheduler", "M", "task-scheduler"],
        ["hand-of-straights", "Hand of Straights", "M", "hand-of-straights"],
        ["design-twitter", "Design Twitter", "M", "design-twitter"],
        ["minimum-cost-to-connect-sticks", "Minimum Cost to Connect Sticks", "M", "minimum-cost-to-connect-sticks"],
        ["maximum-sum-combination", "Maximum Sum Combination", "M"],
        ["find-median-from-data-stream", "Find Median from Data Stream", "H", "find-median-from-data-stream"],
        ["top-k-frequent-elements", "Top K Frequent Elements", "M", "top-k-frequent-elements"],
      ] },
    ],
  },
  {
    id: "graphs", name: "Graphs", when: "Week 4", need: [1, 13, 4],
    groups: [
      { name: "Theory and traversals", topic: "graph-representations", rows: [
        ["introduction-to-graph", "Introduction to Graph", "L", "/blogs/data-structure-and-algorithm/graphs/introduction-to-graph"],
        ["traversal-techniques", "Traversal Techniques", "M"],
        ["connected-components", "Connected Components", "M", "number-of-connected-components-in-an-undirected-graph"],
      ] },
      { name: "Traversal Problems", topic: "bfs", rows: [
        ["number-of-provinces", "Number of provinces", "M", "number-of-provinces"],
        ["number-of-islands", "Number of islands", "M", "number-of-islands"],
        ["flood-fill-algorithm", "Flood fill algorithm", "E", "flood-fill"],
        ["number-of-enclaves", "Number of enclaves", "M", "number-of-enclaves"],
        ["rotten-oranges", "Rotten Oranges", "M", "rotting-oranges"],
        ["distance-of-nearest-cell-having-one", "Distance of nearest cell having one", "M", "01-matrix"],
        ["surrounded-regions", "Surrounded Regions", "M", "surrounded-regions"],
        ["number-of-distinct-islands", "Number of distinct islands", "M", "number-of-distinct-islands"],
      ] },
      { name: "Cycles", topic: "dfs", rows: [
        ["detect-a-cycle-in-an-undirected-graph", "Detect a cycle in an undirected graph", "M"],
        ["bipartite-graph", "Bipartite graph", "M", "is-graph-bipartite"],
        ["topological-sort-or-kahns-algorithm", "Topological sort or Kahn's algorithm", "M"],
        ["detect-a-cycle-in-a-directed-graph", "Detect a cycle in a directed graph", "M", "course-schedule"],
      ] },
      { name: "Hard Problems", topic: "topological-sort", rows: [
        ["find-eventual-safe-states", "Find eventual safe states", "M", "find-eventual-safe-states"],
        ["course-schedule-i", "Course Schedule I", "M", "course-schedule"],
        ["course-schedule-ii", "Course Schedule II", "M", "course-schedule-ii"],
        ["alient-dictionary", "Alien Dictionary", "H", "alien-dictionary"],
        ["shortest-path-in-dag", "Shortest path in DAG", "M"],
        ["shortest-path-in-undirected-graph-with-unit-weights", "Shortest path in undirected graph with unit weights", "M"],
        ["word-ladder-i", "Word ladder I", "H", "word-ladder"],
        ["word-ladder-ii", "Word ladder II", "H", "word-ladder-ii"],
      ] },
      { name: "Shortest Path Algorithms", topic: "shortest-paths", rows: [
        ["dijkstra's-algorithm", "Dijkstra's algorithm", "M"],
        ["print-shortest-path-", "Print Shortest Path", "M"],
        ["shortest-path-with-minimum-effort", "Shortest Distance in a Binary Maze", "M", "shortest-path-in-binary-matrix"],
        ["path-with-minimum-effort", "Path with minimum effort", "M", "path-with-minimum-effort"],
        ["cheapest-flight-within-k-stops", "Cheapest flight within K stops", "M", "cheapest-flights-within-k-stops"],
        ["minimum-multiplications-to-reach-end", "Minimum multiplications to reach end", "H"],
        ["number-of-ways-to-arrive-at-destination", "Number of ways to arrive at destination", "M", "number-of-ways-to-arrive-at-destination"],
        ["bellman-ford-algorithm", "Bellman ford algorithm", "H"],
        ["floyd-warshall-algorithm", "Floyd warshall algorithm", "H"],
        ["find-the-city-with-the-smallest-number-of-neighbors", "Find the city with the smallest number of neighbors", "M", "find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance"],
        ["network-delay-time", "Network Delay Time", "M", "network-delay-time"],
        ["swim-in-rising-water", "Swim in Rising Water", "H", "swim-in-rising-water"],
      ] },
      { name: "Minimum Spanning Tree", topic: "mst", rows: [
        ["mst-theory", "MST theory", "L", "/blogs/data-structure-and-algorithm/graphs/mst-theory"],
        ["disjoint-set-", "Disjoint Set", "M"],
        ["find-the-mst-weight", "Find the MST weight", "M", "connecting-cities-with-minimum-cost"],
      ] },
      { name: "Hard Problems II", topic: "union-find", rows: [
        ["number-of-operations-to-make-network-connected", "Number of operations to make network connected", "M", "number-of-operations-to-make-network-connected"],
        ["accounts-merge", "Accounts merge", "M", "accounts-merge"],
        ["number-of-islands-ii", "Number of islands II", "H", "number-of-islands-ii"],
        ["making-a-large-island", "Making a large island", "H", "making-a-large-island"],
        ["most-stones-removed-with-same-row-or-column", "Most stones removed with same row or column", "M", "most-stones-removed-with-same-row-or-column"],
      ] },
      { name: "Additional Algorithms", topic: "advanced-graphs", rows: [
        ["kosaraju's-algorithm", "Kosaraju's algorithm", "H"],
        ["bridges-in-graph", "Bridges in graph", "H", "critical-connections-in-a-network"],
        ["articulation-point-in-graph", "Articulation point in graph", "H"],
      ] },
    ],
  },
  {
    id: "dp", name: "Dynamic Programming", when: "Weeks 5–6", need: [2, 19, 6],
    groups: [
      { name: "Introduction", topic: "dp-2d", rows: [
        ["introduction-to-dp", "Introduction to DP", "L", "/blogs/data-structure-and-algorithm/dynamic-programming/dynamic-programming-memoization-tabulation"],
      ] },
      { name: "1D DP", topic: "dp-1d", rows: [
        ["climbing-stairs", "Climbing stairs", "E", "climbing-stairs"],
        ["frog-jump", "Frog Jump", "M"],
        ["frog-jump-with-k-distances", "Frog jump with K distances", "M"],
        ["maximum-sum-of-non-adjacent-elements", "Maximum sum of non adjacent elements", "M", "house-robber"],
        ["house-robber", "House robber", "M", "house-robber-ii"],
      ] },
      { name: "2D DP", topic: "dp-2d", rows: [
        ["ninja's-training", "Ninja's training", "M"],
      ] },
      { name: "DP on grids", topic: "dp-2d", rows: [
        ["grid-unique-paths", "Grid unique paths", "M", "unique-paths"],
        ["unique-paths-ii", "Unique paths II", "M", "unique-paths-ii"],
        ["minimum-falling-path-sum", "Minimum Falling Path Sum", "M", "minimum-falling-path-sum"],
        ["triangle", "Triangle", "M", "triangle"],
        ["cherry-pickup-ii", "Cherry pickup II", "H", "cherry-pickup-ii"],
        ["count-square-submatrices-with-all-one", "Count Square Submatrices with All Ones", "M", "count-square-submatrices-with-all-ones"],
      ] },
      { name: "DP on stocks", topic: "dp-1d", rows: [
        ["best-time-to-buy-and-sell-stock", "Best time to buy and sell stock", "E", "best-time-to-buy-and-sell-stock"],
        ["best-time-to-buy-and-sell-stock-ii", "Best time to buy and sell stock II", "M", "best-time-to-buy-and-sell-stock-ii"],
        ["best-time-to-buy-and-sell-stock-iii", "Best time to buy and sell stock III", "H", "best-time-to-buy-and-sell-stock-iii"],
        ["best-time-to-buy-and-sell-stock-iv", "Best time to buy and sell stock IV", "H", "best-time-to-buy-and-sell-stock-iv"],
        ["best-time-to-buy-and-sell-stock-with-cooldown-and-transaction-fees", "Best time to buy and sell stock with transaction fees", "M", "best-time-to-buy-and-sell-stock-with-transaction-fee"],
        ["best-time-to-buy-and-sell-stock-with-cooldown", "Best Time to Buy and Sell Stock with Cooldown", "M", "best-time-to-buy-and-sell-stock-with-cooldown"],
      ] },
      { name: "DP on subsequences", topic: "dp-2d", rows: [
        ["subset-sum-equals-to-target", "Subset sum equals to target", "M"],
        ["partition-equal-subset-sum", "Partition equal subset sum", "M", "partition-equal-subset-sum"],
        ["partition-a-set-into-two-subsets-with-minimum-absolute-sum-difference", "Partition a set into two subsets with minimum absolute sum difference", "M", "last-stone-weight-ii"],
        ["count-subsets-with-sum-k", "Count subsets with sum K", "M"],
        ["count-partitions-with-given-difference", "Count partitions with given difference", "M"],
        ["0-and-1-knapsack", "0 and 1 Knapsack", "M"],
        ["minimum-coins", "Minimum coins", "M", "coin-change"],
        ["target-sum", "Target sum", "M", "target-sum"],
        ["coin-change-ii", "Coin change II", "M", "coin-change-ii"],
        ["unbounded-knapsack", "Unbounded knapsack", "M"],
        ["rod-cutting-problem", "Rod cutting problem", "H"],
      ] },
      { name: "LIS", topic: "dp-1d", rows: [
        ["longest-increasing-subsequence", "Longest Increasing Subsequence", "M", "longest-increasing-subsequence"],
        ["print-longest-increasing-subsequence", "Print Longest Increasing Subsequence", "H"],
        ["largest-divisible-subset", "Largest Divisible Subset", "M", "largest-divisible-subset"],
        ["longest-string-chain", "Longest String Chain", "M", "longest-string-chain"],
        ["longest-bitonic-subsequence", "Longest Bitonic Subsequence", "M"],
        ["number-of-longest-increasing-subsequences", "Number of Longest Increasing Subsequences", "M", "number-of-longest-increasing-subsequence"],
      ] },
      { name: "DP on strings", topic: "dp-2d", rows: [
        ["longest-common-subsequence", "Longest common subsequence", "M", "longest-common-subsequence"],
        ["longest-common-substring", "Longest common substring", "M"],
        ["longest-palindromic-subsequence", "Longest palindromic subsequence", "M", "longest-palindromic-subsequence"],
        ["minimum-insertions-to-make-string-palindrome", "Minimum insertions to make string palindrome", "H", "minimum-insertion-steps-to-make-a-string-palindrome"],
        ["minimum-insertions-or-deletions-to-convert-string-a-to-b", "Minimum insertions or deletions to convert string A to B", "M", "delete-operation-for-two-strings"],
        ["shortest-common-supersequence", "Shortest common supersequence", "H", "shortest-common-supersequence"],
        ["distinct-subsequences", "Distinct subsequences", "H", "distinct-subsequences"],
        ["edit-distance", "Edit distance", "M", "edit-distance"],
        ["wildcard-matching", "Wildcard matching", "H", "wildcard-matching"],
        ["word-break", "Word Break", "M", "word-break"],
        ["count-palindromic-subsequences", "Count Palindromic Subsequences", "H", "count-palindromic-subsequences"],
      ] },
      { name: "MCM DP", topic: "dp-advanced", rows: [
        ["matrix-chain-multiplication", "Matrix chain multiplication", "H"],
        ["burst-balloons", "Burst balloons", "H", "burst-balloons"],
        ["palindrome-partitioning-ii-", "Palindrome partitioning II", "H", "palindrome-partitioning-ii"],
        ["partition-array-for-maximum-sum", "Partition Array for Maximum Sum", "M", "partition-array-for-maximum-sum"],
        ["minimum-cost-to-cut-the-stick", "Minimum cost to cut the stick", "H", "minimum-cost-to-cut-a-stick"],
        ["different-ways-to-evaluate-a-boolean-expression", "Different Ways to Evaluate a Boolean Expression", "H", "parsing-a-boolean-expression"],
      ] },
    ],
  },
  {
    id: "tries", name: "Tries", when: "Week 6", need: [0, 2, 1],
    groups: [
      { name: "Theory", topic: "tries", rows: [
        ["bit-prerequisites-for-trie-problems", "Bit PreRequisites for TRIE Problems", "L", "/blogs/data-structure-and-algorithm/tries/bit-prerequisites-for-trie-problems"],
        ["trie-implementation-and-operations", "Trie Implementation and Operations", "M", "implement-trie-prefix-tree"],
        ["trie-implementation-and-advanced-operations", "Trie Implementation and Advanced Operations", "M", "implement-trie-ii-prefix-tree"],
      ] },
      { name: "Problems", topic: "tries", rows: [
        ["longest-word-with-all-prefixes", "Longest Word with All Prefixes", "M", "longest-word-with-all-prefixes"],
        ["number-of-distinct-substrings-in-a-string", "Number of distinct substrings in a string", "M", "number-of-distinct-substrings-in-a-string"],
        ["maximum-xor-of-two-numbers-in-an-array", "Maximum XOR of two numbers in an array", "M", "maximum-xor-of-two-numbers-in-an-array"],
        ["maximum-xor-with-an-element-from-an-array", "Maximum Xor with an element from an array", "H", "maximum-xor-with-an-element-from-array"],
      ] },
    ],
  },
  {
    id: "advanced-strings", name: "Advanced Strings", when: "Any time", need: null,
    groups: [
      { name: "Medium Problems", topic: "arrays-strings", rows: [
        ["reverse-every-word-in-a-string", "Reverse every word in a string", "M", "reverse-words-in-a-string"],
        ["minimum-number-of-bracket-reversals-to-make-an-expression-balanced", "Minimum number of bracket reversals to make an expression balanced", "M"],
        ["count-and-say", "Count and say", "M", "count-and-say"],
      ] },
      { name: "Advanced Problems (Less asked)", topic: "arrays-strings", rows: [
        ["hashing-in-strings-theory", "Hashing In Strings | Theory", "L", "/blogs/data-structure-and-algorithm/hashing/string-hashing-rolling-hash"],
        ["rabin-karp-algorithm", "Rabin Karp Algorithm", "M", "repeated-string-match"],
        ["z-function", "Z function", "H"],
        ["kmp-algorithm-or-lps-array", "KMP Algorithm or LPS array", "E", "find-the-index-of-the-first-occurrence-in-a-string"],
        ["shortest-palindrome", "Shortest Palindrome", "H", "shortest-palindrome"],
        ["longest-happy-prefix", "Longest happy prefix", "H", "longest-happy-prefix"],
      ] },
    ],
  },
  {
    id: "maths", name: "Maths", when: "Week 8", need: [0, 1, 0],
    groups: [
      { name: "Sieve of Eratosthenes", topic: "math", rows: [
        ["print-all-primes-till-n", "Print all primes till N", "M"],
        ["prime-factorisation-of-a-number", "Prime factorisation of a Number", "M"],
        ["count-primes-in-range-l-to-r", "Count primes in range L to R", "M", "count-primes"],
      ] },
    ],
  },
];

/** Library id of a sheet row's problem (null for lessons). */
export function sheetProblemId([slug, , level, link]: SheetRow): string | null {
  if (level === "L") return null;
  return link ?? `tuf-${slug.replace(/[^a-z0-9-]/g, "")}`;
}

/** Id used to tick a lesson off. A lesson listed twice is one lesson. */
export const sheetLessonId = (slug: string) => `lesson-${slug}`;

export function sheetRowUrl([slug, , level, link]: SheetRow): string {
  if (level === "L") return link ? `https://takeuforward.org${link}` : SHEET_URL;
  return link ? `https://leetcode.com/problems/${link}/` : `https://takeuforward.org/practice/dsa/${encodeURIComponent(slug).replace(/'/g, "%27")}`;
}

const DIFFICULTY: Record<"E" | "M" | "H", Difficulty> = { E: "easy", M: "medium", H: "hard" };
const MINUTES = { E: 15, M: 25, H: 45 } as const;

/** Everything on the sheet is optional practice ("extension"), so it never makes a topic harder to complete. */
const own: ProblemDef[] = sheetSections.flatMap((s) => s.groups.flatMap((g) => g.rows.flatMap((row): ProblemDef[] => {
  const [, title, level, link] = row;
  if (level === "L" || link) return [];
  return [{
    // "Pattern 1" means nothing in the library without its sheet heading.
    slug: sheetProblemId(row)!, title: g.name === "Patterns" ? `Printing ${title.toLowerCase()}` : title, difficulty: DIFFICULTY[level], pattern: s.name.toLowerCase(), minutes: MINUTES[level],
    topic: g.topic, set: "extension", platform: "takeuforward", url: sheetRowUrl(row),
  }];
})));

// LeetCode problems the sheet links to that weren't in the library yet.
const PREMIUM = new Set([
  "armstrong-number", "buildings-with-an-ocean-view", "maximum-size-subarray-sum-equals-k", "median-of-a-row-wise-sorted-matrix", "plus-one-linked-list", "longest-substring-with-at-most-k-distinct-characters", "minimum-window-subsequence", "boundary-of-binary-tree", "largest-bst-subtree", "minimum-cost-to-connect-sticks", "count-palindromic-subsequences", "implement-trie-ii-prefix-tree", "longest-word-with-all-prefixes", "number-of-distinct-substrings-in-a-string",
]);
const leetcode: ProblemDef[] = [
  ...problemsFor("math", [
    ["armstrong-number", "Armstrong Number", "E", "beginner warm-up", 15, "extension"],
  ]),
  ...problemsFor("arrays-strings", [
    ["largest-odd-number-in-string", "Largest Odd Number in String", "E", "beginner warm-up", 15, "extension"],
    ["rotate-string", "Rotate String", "E", "beginner warm-up", 15, "extension"],
    ["max-consecutive-ones", "Max Consecutive Ones", "E", "arrays", 15, "extension"],
    ["buildings-with-an-ocean-view", "Buildings With an Ocean View", "M", "arrays", 25, "extension"],
    ["rearrange-array-elements-by-sign", "Rearrange Array Elements by Sign", "M", "arrays", 25, "extension"],
    ["remove-outermost-parentheses", "Remove Outermost Parentheses", "E", "strings", 15, "extension"],
    ["maximum-nesting-depth-of-the-parentheses", "Maximum Nesting Depth of the Parentheses", "E", "strings", 15, "extension"],
    ["sum-of-beauty-of-all-substrings", "Sum of Beauty of All Substrings", "M", "strings", 25, "extension"],
    ["count-and-say", "Count and Say", "M", "advanced strings", 25, "extension"],
    ["repeated-string-match", "Repeated String Match", "M", "advanced strings", 25, "extension"],
    ["shortest-palindrome", "Shortest Palindrome", "H", "advanced strings", 45, "extension"],
    ["longest-happy-prefix", "Longest Happy Prefix", "H", "advanced strings", 45, "extension"],
  ]),
  ...problemsFor("recursion", [
    ["check-if-array-is-sorted-and-rotated", "Check if Array Is Sorted and Rotated", "E", "beginner warm-up", 15, "extension"],
  ]),
  ...problemsFor("hashing", [
    ["maximum-size-subarray-sum-equals-k", "Maximum Size Subarray Sum Equals k", "M", "hashing", 25, "extension"],
  ]),
  ...problemsFor("binary-search", [
    ["search-a-2d-matrix-ii", "Search a 2D Matrix II", "M", "binary search", 25, "extension"],
    ["find-a-peak-element-ii", "Find a Peak Element II", "M", "binary search", 25, "extension"],
    ["median-of-a-row-wise-sorted-matrix", "Median of a Row Wise Sorted Matrix", "M", "binary search", 25, "extension"],
  ]),
  ...problemsFor("backtracking", [
    ["combination-sum-iii", "Combination Sum III", "M", "recursion", 25, "extension"],
  ]),
  ...problemsFor("linked-lists", [
    ["plus-one-linked-list", "Plus One Linked List", "M", "linked list", 25, "extension"],
  ]),
  ...problemsFor("bit-manipulation", [
    ["minimum-bit-flips-to-convert-number", "Minimum Bit Flips to Convert Number", "E", "bit manipulation", 15, "extension"],
  ]),
  ...problemsFor("sliding-window", [
    ["longest-substring-with-at-most-k-distinct-characters", "Longest Substring with At Most K Distinct Characters", "M", "sliding window & two pointers", 25, "extension"],
    ["minimum-window-subsequence", "Minimum Window Subsequence", "H", "sliding window & two pointers", 45, "extension"],
    ["number-of-substrings-containing-all-three-characters", "Number of Substrings Containing All Three Characters", "M", "sliding window & two pointers", 25, "extension"],
    ["binary-subarrays-with-sum", "Binary Subarrays With Sum", "M", "sliding window & two pointers", 25, "extension"],
  ]),
  ...problemsFor("trees", [
    ["binary-tree-preorder-traversal", "Binary Tree Preorder Traversal", "E", "binary trees", 15, "extension"],
    ["binary-tree-postorder-traversal", "Binary Tree Postorder Traversal", "E", "binary trees", 15, "extension"],
    ["boundary-of-binary-tree", "Boundary of Binary Tree", "M", "binary trees", 25, "extension"],
    ["count-complete-tree-nodes", "Count Complete Tree Nodes", "M", "binary trees", 25, "extension"],
    ["construct-binary-tree-from-inorder-and-postorder-traversal", "Construct Binary Tree from Inorder and Postorder Traversal", "M", "binary trees", 25, "extension"],
  ]),
  ...problemsFor("bst", [
    ["largest-bst-subtree", "Largest BST Subtree", "M", "binary search trees", 25, "extension"],
  ]),
  ...problemsFor("heaps", [
    ["rank-transform-of-an-array", "Rank Transform of an Array", "E", "heaps", 15, "extension"],
    ["minimum-cost-to-connect-sticks", "Minimum Cost to Connect Sticks", "M", "heaps", 25, "extension"],
  ]),
  ...problemsFor("dp-2d", [
    ["count-square-submatrices-with-all-ones", "Count Square Submatrices with All Ones", "M", "dynamic programming", 25, "extension"],
    ["last-stone-weight-ii", "Last Stone Weight II", "M", "dynamic programming", 25, "extension"],
    ["minimum-insertion-steps-to-make-a-string-palindrome", "Minimum Insertion Steps to Make a String Palindrome", "H", "dynamic programming", 45, "extension"],
    ["delete-operation-for-two-strings", "Delete Operation for Two Strings", "M", "dynamic programming", 25, "extension"],
    ["shortest-common-supersequence", "Shortest Common Supersequence", "H", "dynamic programming", 45, "extension"],
    ["count-palindromic-subsequences", "Count Palindromic Subsequences", "H", "dynamic programming", 45, "extension"],
  ]),
  ...problemsFor("dp-1d", [
    ["largest-divisible-subset", "Largest Divisible Subset", "M", "dynamic programming", 25, "extension"],
    ["longest-string-chain", "Longest String Chain", "M", "dynamic programming", 25, "extension"],
  ]),
  ...problemsFor("dp-advanced", [
    ["palindrome-partitioning-ii", "Palindrome Partitioning II", "H", "dynamic programming", 45, "extension"],
    ["partition-array-for-maximum-sum", "Partition Array for Maximum Sum", "M", "dynamic programming", 25, "extension"],
    ["parsing-a-boolean-expression", "Parsing A Boolean Expression", "H", "dynamic programming", 45, "extension"],
  ]),
  ...problemsFor("tries", [
    ["implement-trie-ii-prefix-tree", "Implement Trie II (Prefix Tree)", "M", "tries", 25, "extension"],
    ["longest-word-with-all-prefixes", "Longest Word With All Prefixes", "M", "tries", 25, "extension"],
    ["number-of-distinct-substrings-in-a-string", "Number of Distinct Substrings in a String", "M", "tries", 25, "extension"],
  ]),
].map((p) => (PREMIUM.has(p.slug) ? { ...p, premium: true } : p));

export const striverProblems: ProblemDef[] = [...leetcode, ...own];

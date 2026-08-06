export interface CodingChallenge {
  id: string;
  code: string; // e.g. "#001"
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  category: string;
  timeLimit: string;
  acceptedRate: string;
  description: string;
  examples: {
    input: string;
    output: string;
    explanation?: string;
  }[];
  constraints: string[];
  languages: {
    [key: string]: {
      label: string;
      filename: string;
      monacoLanguage: string;
      code: string;
      tests: string;
    };
  };
  complexity: {
    time: string;
    space: string;
    timeDesc: string;
    spaceDesc: string;
  };
  aiAnnotations: {
    line: number;
    tag: string;
    type: "success" | "info" | "warning";
    title: string;
    text: string;
  }[];
  skillMetrics: {
    subject: string;
    A: number;
    fullMark: number;
  }[];
  evaluationSample: {
    candidateName: string;
    role: string;
    overallScore: number; // 0 - 100
    status: "PASSED" | "REVIEW_NEEDED" | "FAILED";
    timeTaken: string;
    totalTime: string;
    testCasesPassed: number;
    totalTestCases: number;
    codeQualityRating: string; // e.g., "A+ (95%)"
    efficiencyRating: string; // e.g., "O(N) Optimal"
    cleanlinessRating: string; // e.g., "Modular & Readable"
    feedbackSummary: string;
    strengths: string[];
    improvements: string[];
  };
}

export const LIVE_CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: "001",
    code: "#001",
    title: "Two Sum",
    difficulty: "EASY",
    category: "Hash Maps & Arrays",
    timeLimit: "30 mins",
    acceptedRate: "49.8%",
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.",
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
      },
    ],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists.",
    ],
    languages: {
      python: {
        label: "Python 3.10",
        filename: "solution.py",
        monacoLanguage: "python",
        code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # Maps value to its index
        seen = {}
        
        for i, num in enumerate(nums):
            complement = target - num
            
            if complement in seen:
                return [seen[complement], i]
                
            seen[num] = i
            
        return [] # No solution found`,
        tests: `import unittest

class TestTwoSum(unittest.TestCase):
    def test_basic(self):
        s = Solution()
        self.assertEqual(s.twoSum([2, 7, 11, 15], 9), [0, 1])
        self.assertEqual(s.twoSum([3, 2, 4], 6), [1, 2])

if __name__ == '__main__':
    unittest.main()`,
      },
      javascript: {
        label: "JavaScript (Node 18)",
        filename: "solution.js",
        monacoLanguage: "javascript",
        code: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) {
      return [map.get(diff), i];
    }
    map.set(nums[i], i);
  }
  return [];
}`,
        tests: `console.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]
console.log(twoSum([3, 2, 4], 6)); // [1, 2]`,
      },
    },
    complexity: {
      time: "O(N)",
      space: "O(N)",
      timeDesc: "Optimal single-pass hash map approach.",
      spaceDesc: "Requires O(N) space for the hash map storage.",
    },
    aiAnnotations: [
      {
        line: 6,
        tag: "pythonic",
        type: "success",
        title: "Line 6: enumerate()",
        text: "Excellent use of enumerate instead of range(len()). Clean and Pythonic iterator usage.",
      },
      {
        line: 9,
        tag: "edge_case",
        type: "info",
        title: "Edge Case Check",
        text: "What if the input contains negative numbers? Your logic handles negative values since dictionary keys support negative integers.",
      },
    ],
    skillMetrics: [
      { subject: "Hash Maps", A: 90, fullMark: 100 },
      { subject: "Arrays", A: 85, fullMark: 100 },
      { subject: "Optimization", A: 95, fullMark: 100 },
      { subject: "Logic & Readability", A: 88, fullMark: 100 },
    ],
    evaluationSample: {
      candidateName: "Alex Nguyen",
      role: "Senior Full-Stack Engineer Candidate",
      overallScore: 94,
      status: "PASSED",
      timeTaken: "12m 45s",
      totalTime: "30m 00s",
      testCasesPassed: 15,
      totalTestCases: 15,
      codeQualityRating: "A+ (96%)",
      efficiencyRating: "Optimal O(N)",
      cleanlinessRating: "High (Clean BEM / PEP8)",
      feedbackSummary:
        "The candidate demonstrated exceptional command over hash table lookups, writing single-pass O(N) solution with clear naming conventions and complete edge-case handling.",
      strengths: [
        "Single-pass O(N) linear time complexity implementation",
        "Idiomatic Python syntax using enumerate and typed annotations",
        "Clean variable naming (seen, complement)",
      ],
      improvements: [
        "Consider adding docstring with complexity bounds for enterprise codebases",
      ],
    },
  },
  {
    id: "002",
    code: "#002",
    title: "Valid Anagram",
    difficulty: "EASY",
    category: "Strings & Sorting",
    timeLimit: "25 mins",
    acceptedRate: "62.4%",
    description:
      "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.\n\nAn Anagram is a word or phrase formed by rearranging the letters of a different word or phrase, typically using all the original letters exactly once.",
    examples: [
      {
        input: 's = "anagram", t = "nagaram"',
        output: "true",
      },
      {
        input: 's = "rat", t = "car"',
        output: "false",
      },
    ],
    constraints: [
      "1 <= s.length, t.length <= 5 * 10^4",
      "s and t consist of lowercase English letters.",
    ],
    languages: {
      python: {
        label: "Python 3.10",
        filename: "solution.py",
        monacoLanguage: "python",
        code: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
            
        count = {}
        for char in s:
            count[char] = count.get(char, 0) + 1
            
        for char in t:
            if char not in count or count[char] == 0:
                return False
            count[char] -= 1
            
        return True`,
        tests: `assert Solution().isAnagram("anagram", "nagaram") == True
assert Solution().isAnagram("rat", "car") == False`,
      },
    },
    complexity: {
      time: "O(N)",
      space: "O(1)",
      timeDesc: "O(N) loop iterating over characters in string.",
      spaceDesc: "O(1) auxiliary space because character set is limited to 26 letters.",
    },
    aiAnnotations: [
      {
        line: 3,
        tag: "early_exit",
        type: "success",
        title: "Line 3: Length Check Guard",
        text: "Early exit optimization when string lengths differ avoids unnecessary iterations.",
      },
    ],
    skillMetrics: [
      { subject: "Strings", A: 92, fullMark: 100 },
      { subject: "Hash Maps", A: 88, fullMark: 100 },
      { subject: "Optimization", A: 90, fullMark: 100 },
      { subject: "Logic & Readability", A: 95, fullMark: 100 },
    ],
    evaluationSample: {
      candidateName: "Minh Tran",
      role: "Backend Engineer Candidate",
      overallScore: 90,
      status: "PASSED",
      timeTaken: "08m 10s",
      totalTime: "25m 00s",
      testCasesPassed: 10,
      totalTestCases: 10,
      codeQualityRating: "A (90%)",
      efficiencyRating: "O(N) Time / O(1) Space",
      cleanlinessRating: "High",
      feedbackSummary:
        "Fast and effective solution utilizing character frequency table. Checked string length early.",
      strengths: ["Early return length guard", "Frequency map approach"],
      improvements: ["Could use collections.Counter for brevity in Python"],
    },
  },
  {
    id: "003",
    code: "#003",
    title: "LRU Cache Implementation",
    difficulty: "MEDIUM",
    category: "Design & Data Structures",
    timeLimit: "45 mins",
    acceptedRate: "41.1%",
    description:
      "Design a data structure that follows the constraints of a **Least Recently Used (LRU) Cache**.\n\nImplement the `LRUCache` class:\n- `LRUCache(capacity)` Initialize the LRU cache with positive size capacity.\n- `get(key)` Return the value of the key if the key exists, otherwise return `-1`.\n- `put(key, value)` Update the value of the key if the key exists. Otherwise, add the key-value pair to the cache. If the number of keys exceeds the capacity from this operation, **evict** the least recently used key.",
    examples: [
      {
        input:
          '["LRUCache", "put", "put", "get", "put", "get", "put", "get", "get", "get"]\n[[2], [1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]]',
        output: "[null, null, null, 1, null, -1, null, -1, 3, 4]",
      },
    ],
    constraints: [
      "1 <= capacity <= 3000",
      "0 <= key <= 10^4",
      "Both get and put must run in O(1) average time complexity.",
    ],
    languages: {
      python: {
        label: "Python 3.10",
        filename: "solution.py",
        monacoLanguage: "python",
        code: `class Node:
    def __init__(self, key: int, val: int):
        self.key, self.val = key, val
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.cache = {} # Map key to Node
        
        # Left = LRU, Right = Most Recent
        self.left, self.right = Node(0, 0), Node(0, 0)
        self.left.next, self.right.prev = self.right, self.left

    def remove(self, node):
        prev, nxt = node.prev, node.next
        prev.next, nxt.prev = nxt, prev

    def insert(self, node):
        prev, nxt = self.right.prev, self.right
        prev.next = nxt.prev = node
        node.prev, node.next = prev, nxt

    def get(self, key: int) -> int:
        if key in self.cache:
            self.remove(self.cache[key])
            self.insert(self.cache[key])
            return self.cache[key].val
        return -1

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.remove(self.cache[key])
        self.cache[key] = Node(key, value)
        self.insert(self.cache[key])
        
        if len(self.cache) > self.cap:
            lru = self.left.next
            self.remove(lru)
            del self.cache[lru.key]`,
        tests: `# Test LRU Cache operations`,
      },
    },
    complexity: {
      time: "O(1)",
      space: "O(Capacity)",
      timeDesc: "Constant O(1) time for both get and put operations via Doubly Linked List + Hash Map.",
      spaceDesc: "O(Capacity) space storing up to capacity items.",
    },
    aiAnnotations: [
      {
        line: 11,
        tag: "design",
        type: "success",
        title: "Dummy Head & Tail Nodes",
        text: "Using dummy head (left) and tail (right) nodes removes null-pointer edge cases during list manipulations.",
      },
    ],
    skillMetrics: [
      { subject: "Data Structures", A: 96, fullMark: 100 },
      { subject: "Linked Lists", A: 94, fullMark: 100 },
      { subject: "Optimization", A: 95, fullMark: 100 },
      { subject: "System Design", A: 90, fullMark: 100 },
    ],
    evaluationSample: {
      candidateName: "Phuong Le",
      role: "Senior Systems Engineer Candidate",
      overallScore: 96,
      status: "PASSED",
      timeTaken: "28m 15s",
      totalTime: "45m 00s",
      testCasesPassed: 20,
      totalTestCases: 20,
      codeQualityRating: "A+ (97%)",
      efficiencyRating: "O(1) Strict Constant Time",
      cleanlinessRating: "Exceptional Modular Architecture",
      feedbackSummary:
        "Masterful design using custom Doubly-Linked-List paired with Hash Map to achieve true O(1) operational complexity.",
      strengths: [
        "Doubly linked list helper methods (insert, remove)",
        "Dummy sentinel nodes for zero edge-case bugs",
        "Clear distinction between state eviction and update",
      ],
      improvements: [
        "In Python production, OrderedDict provides built-in LRU features",
      ],
    },
  },
  {
    id: "004",
    code: "#004",
    title: "Merge K Sorted Lists",
    difficulty: "HARD",
    category: "Trees & Heap / Priority Queue",
    timeLimit: "60 mins",
    acceptedRate: "51.2%",
    description:
      "You are given an array of `k` linked-lists `lists`, each linked-list is sorted in ascending order.\n\nMerge all the linked-lists into one sorted linked-list and return it.",
    examples: [
      {
        input: "lists = [[1,4,5],[1,3,4],[2,6]]",
        output: "[1,1,2,3,4,4,5,6]",
        explanation: "The linked-lists are:\n[\n  1->4->5,\n  1->3->4,\n  2->6\n]\nmerging them into one sorted list:\n1->1->2->3->4->4->5->6",
      },
    ],
    constraints: [
      "k == lists.length",
      "0 <= k <= 10^4",
      "0 <= lists[i].length <= 500",
    ],
    languages: {
      python: {
        label: "Python 3.10",
        filename: "solution.py",
        monacoLanguage: "python",
        code: `import heapq

class Solution:
    def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
        heap = []
        for i, l in enumerate(lists):
            if l:
                heapq.heappush(heap, (l.val, i, l))
                
        dummy = ListNode(0)
        curr = dummy
        
        while heap:
            val, i, node = heapq.heappop(heap)
            curr.next = node
            curr = curr.next
            if node.next:
                heapq.heappush(heap, (node.next.val, i, node.next))
                
        return dummy.next`,
        tests: `# Heap merge unit test`,
      },
    },
    complexity: {
      time: "O(N log K)",
      space: "O(K)",
      timeDesc: "N total nodes processed with O(log K) heap operations.",
      spaceDesc: "O(K) auxiliary heap storage for K list heads.",
    },
    aiAnnotations: [
      {
        line: 7,
        tag: "heap",
        type: "success",
        title: "Tuple Tie-Breaking",
        text: "Smart inclusion of index i in heap tuple to avoid uncomparable ListNode comparisons.",
      },
    ],
    skillMetrics: [
      { subject: "Heaps", A: 95, fullMark: 100 },
      { subject: "Linked Lists", A: 92, fullMark: 100 },
      { subject: "Divide & Conquer", A: 88, fullMark: 100 },
      { subject: "Optimization", A: 94, fullMark: 100 },
    ],
    evaluationSample: {
      candidateName: "Hoang Nam",
      role: "Algorithms & Optimization Specialist",
      overallScore: 92,
      status: "PASSED",
      timeTaken: "34m 50s",
      totalTime: "60m 00s",
      testCasesPassed: 25,
      totalTestCases: 25,
      codeQualityRating: "A (93%)",
      efficiencyRating: "O(N log K) Optimal Min-Heap",
      cleanlinessRating: "High",
      feedbackSummary:
        "Demonstrated optimal heap usage to merge sorted streams efficiently.",
      strengths: ["Min-heap priority queue implementation", "Clean dummy head technique"],
      improvements: ["Alternative Divide and Conquer approach could also achieve O(N log K) without extra heap overhead"],
    },
  },
];

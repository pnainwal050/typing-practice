/*
 * Built-in code snippets for Code mode. Indentation uses spaces; when typing, the app
 * fills in each line's indentation after Enter, so only the code itself is typed.
 */
window.CODE_LANGUAGES = ['JavaScript', 'Python', 'HTML', 'CSS', 'SQL', 'Java'];

window.CODE_SNIPPETS = [
  {
    id: 'js-sum',
    title: 'Sum of an array',
    language: 'JavaScript',
    difficulty: 'easy',
    text: `function sum(numbers) {
  let total = 0;
  for (const n of numbers) {
    total += n;
  }
  return total;
}

console.log(sum([4, 8, 15, 16, 23, 42]));`,
  },
  {
    id: 'js-fetch',
    title: 'Fetch JSON with retry',
    language: 'JavaScript',
    difficulty: 'hard',
    text: `async function fetchJson(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}`,
  },
  {
    id: 'js-debounce',
    title: 'Debounce helper',
    language: 'JavaScript',
    difficulty: 'normal',
    text: `const debounce = (fn, wait = 250) => {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
};

const onResize = debounce(() => console.log(window.innerWidth));
window.addEventListener('resize', onResize);`,
  },
  {
    id: 'py-fizzbuzz',
    title: 'FizzBuzz',
    language: 'Python',
    difficulty: 'easy',
    text: `for i in range(1, 31):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
  },
  {
    id: 'py-words',
    title: 'Count words in a file',
    language: 'Python',
    difficulty: 'normal',
    text: `from collections import Counter

def top_words(path, limit=10):
    with open(path, encoding="utf-8") as f:
        words = f.read().lower().split()
    counts = Counter(w.strip(".,!?;:") for w in words)
    return counts.most_common(limit)

for word, count in top_words("notes.txt"):
    print(f"{word:<15} {count}")`,
  },
  {
    id: 'py-class',
    title: 'Bank account class',
    language: 'Python',
    difficulty: 'hard',
    text: `class Account:
    def __init__(self, owner: str, balance: float = 0.0):
        self.owner = owner
        self._balance = balance

    @property
    def balance(self) -> float:
        return round(self._balance, 2)

    def withdraw(self, amount: float) -> None:
        if amount <= 0 or amount > self._balance:
            raise ValueError(f"Invalid amount: {amount!r}")
        self._balance -= amount`,
  },
  {
    id: 'html-form',
    title: 'Sign-up form',
    language: 'HTML',
    difficulty: 'normal',
    text: `<form action="/signup" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>
  <label for="password">Password</label>
  <input id="password" name="password" type="password" minlength="8">
  <button type="submit">Create account</button>
</form>`,
  },
  {
    id: 'html-page',
    title: 'Basic page',
    language: 'HTML',
    difficulty: 'easy',
    text: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>My first page</title>
  </head>
  <body>
    <h1>Hello, world</h1>
    <p>This page was typed by hand.</p>
  </body>
</html>`,
  },
  {
    id: 'css-card',
    title: 'Card component',
    language: 'CSS',
    difficulty: 'normal',
    text: `.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  border: 1px solid #ddd6c7;
  border-radius: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.card:hover {
  border-color: #c2410c;
}`,
  },
  {
    id: 'css-grid',
    title: 'Responsive grid',
    language: 'CSS',
    difficulty: 'hard',
    text: `.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: clamp(12px, 2vw, 24px);
}

@media (max-width: 600px) {
  .grid > :nth-child(n + 4) {
    display: none;
  }
}`,
  },
  {
    id: 'sql-orders',
    title: 'Top customers',
    language: 'SQL',
    difficulty: 'normal',
    text: `SELECT c.name, COUNT(o.id) AS orders, SUM(o.total) AS spent
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
WHERE o.created_at >= '2026-01-01'
GROUP BY c.name
HAVING COUNT(o.id) > 3
ORDER BY spent DESC
LIMIT 10;`,
  },
  {
    id: 'sql-table',
    title: 'Create a table',
    language: 'SQL',
    difficulty: 'easy',
    text: `CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  pages INTEGER,
  published DATE
);`,
  },
  {
    id: 'java-hello',
    title: 'Hello with a loop',
    language: 'Java',
    difficulty: 'easy',
    text: `public class Hello {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.println("Hello number " + i);
        }
    }
}`,
  },
  {
    id: 'java-stream',
    title: 'Filter with streams',
    language: 'Java',
    difficulty: 'hard',
    text: `List<String> names = List.of("Asha", "Ben", "Chen", "Dara", "Eli");

Map<Integer, List<String>> byLength = names.stream()
    .filter(n -> !n.isBlank())
    .collect(Collectors.groupingBy(String::length));

byLength.forEach((len, list) ->
    System.out.printf("%d letters: %s%n", len, list));`,
  },
];

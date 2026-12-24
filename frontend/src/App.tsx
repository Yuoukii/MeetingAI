import { useEffect, useState } from "react";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from "docx";
import { saveAs } from "file-saver";
import "./App.css";

interface Task {
  description: string;
  assignee: string | null;
  deadline: string | null;
}

interface AnalysisResult {
  summary: string;
  tasks: Task[];
}

const exampleText =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму. Также нужно согласовать дизайн с командой.";

function App() {
  const downloadReport = async (
  result: AnalysisResult
) => {
  const sections = [
    new Paragraph({
      text: "MeetingAI",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }),

    new Paragraph({
      text: "Итоги встречи",
      heading: HeadingLevel.HEADING_1,
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: "Дата формирования: ",
          bold: true,
        }),
        new TextRun(
          new Date().toLocaleDateString("ru-RU")
        ),
      ],
    }),

    new Paragraph({
      text: "Краткое резюме",
      heading: HeadingLevel.HEADING_2,
    }),

    new Paragraph({
      text: result.summary,
    }),

    new Paragraph({
      text: "Список задач",
      heading: HeadingLevel.HEADING_2,
    }),
  ];

  if (result.tasks.length === 0) {
    sections.push(
      new Paragraph({
        text: "Согласованные задачи не обнаружены.",
      })
    );
  } else {
    result.tasks.forEach((task, index) => {
      sections.push(
        new Paragraph({
          text: `${index + 1}. ${task.description}`,
          bullet: {
            level: 0,
          },
        })
      );

      if (task.assignee) {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `Ответственный: ${task.assignee}`,
              }),
            ],
          })
        );
      }

      if (task.deadline) {
        sections.push(
          new Paragraph({
            text: `Срок: ${task.deadline}`,
          })
        );
      }
    });
  }

  const document = new Document({
    sections: [
      {
        children: sections,
      },
    ],
  });

  const blob = await Packer.toBlob(document);

  saveAs(blob, "MeetingAI-report.docx");
};
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const savedTheme = localStorage.getItem("meeting-ai-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("meeting-ai-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!transcript.trim()) {
      setError("Введите текст встречи перед анализом.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        "https://meetingai-5il7.onrender.com/api/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transcript: transcript.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Не удалось обработать встречу."
        );
      }

      setResult(data as AnalysisResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Произошла неизвестная ошибка. Попробуйте ещё раз."
      );
    } finally {
      setLoading(false);
    }
  };

  const insertExample = () => {
    setTranscript(exampleText);
    setError("");
  };

  const startNewAnalysis = () => {
    setTranscript("");
    setResult(null);
    setError("");
    setLoading(false);
  };

  return (
    <main className="app">
      <header className="header">
        <a className="brand" href="/">
          <span className="brand-icon">✦</span>
          <span>
            Meeting<span className="brand-accent">AI</span>
          </span>
        </a>

        <div className="header-actions">
          <span className="header-label">
            AI MEETING ASSISTANT
          </span>

          <button
            type="button"
            className={`theme-toggle ${theme === "dark" ? "dark" : ""}`}
            onClick={toggleTheme}
            aria-label="Переключить тему"
            title="Переключить тему"
          >
            <span className="theme-toggle-thumb">
              {theme === "light" ? "☀" : "☾"}
            </span>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow">
          <span className="status-dot" />
          УМНЫЙ ПОМОЩНИК ДЛЯ ВСТРЕЧ
        </div>

        <h1>
          Меньше слов.
          <br />
          <span>Больше результата.</span>
        </h1>

        <p className="hero-description">
          Превратите длинную расшифровку встречи
          в краткое резюме и понятный список задач.
        </p>
      </section>

      <section className="workspace">
        {!loading && !result && (
          <form className="input-card" onSubmit={handleSubmit}>
            <div className="card-heading">
              <div>
                <h2>Расшифровка встречи</h2>
                <p>Вставьте текст разговора для анализа</p>
              </div>

              <span className="file-icon">▤</span>
            </div>

            <textarea
              value={transcript}
              onChange={(event) => {
                setTranscript(event.target.value);
                setError("");
              }}
              placeholder="Вставьте сюда текст вашей встречи..."
              maxLength={30000}
            />

            <div className="input-footer">
              <span>
                {transcript.length.toLocaleString("ru-RU")} / 30 000 символов
              </span>

              <button
                type="button"
                className="example-button"
                onClick={insertExample}
              >
                Попробовать пример ↗
              </button>
            </div>

            {error && (
              <div className="notice error-notice" role="alert">
                {error}
              </div>
            )}

            <button
              className="analyze-button"
              type="submit"
              disabled={loading || !transcript.trim()}
            >
              <span>✦</span>
              Проанализировать встречу
              <span className="button-arrow">→</span>
            </button>

            <p className="privacy-note">
              ✧ Ваш текст обрабатывается с помощью искусственного интеллекта
            </p>
          </form>
        )}

        {loading && (
          <section className="processing-card" aria-live="polite">
            <div className="processing-animation">
              <span className="spinner" />
            </div>

            <span className="section-label">
              MEETINGAI PROCESSING
            </span>

            <h2>Анализируем встречу</h2>

            <p>
              Изучаем расшифровку, выделяем основные договорённости
              и формируем список задач.
            </p>

            <div className="processing-indicator">
              <span />
              Искусственный интеллект обрабатывает текст
            </div>
          </section>
        )}

        {result && (
          <section className="results">
            <div className="result-heading">
              <div>
                <span className="section-label">
                  РЕЗУЛЬТАТ АНАЛИЗА
                </span>
                <h2>Итоги встречи</h2>
                <p>Анализ успешно завершён</p>
              </div>

              <span className="waiting-badge">
                Анализ завершён
              </span>
            </div>

            <div className="result-grid">
              <article className="result-card">
                <div className="result-icon summary-icon">✧</div>
                <h3>Краткое резюме</h3>

                <p>{result.summary}</p>
              </article>

              <article className="result-card">
                <div className="result-icon tasks-icon">✓</div>
                <h3>Список задач</h3>

                {result.tasks.length === 0 ? (
                  <p>На встрече согласованных задач не обнаружено.</p>
                ) : (
                  <ul className="task-list">
                    {result.tasks.map((task, index) => (
                      <li key={index} className="task-item">
                        <strong>{task.description}</strong>

                        {task.assignee && (
                          <span>
                            Ответственный: {task.assignee}
                          </span>
                        )}

                        {task.deadline && (
                          <span>
                            Срок: {task.deadline}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </div>
            <div className="report-actions">
  <button
    type="button"
    className="download-button"
    onClick={() => downloadReport(result)}
  >
    <span>↓</span>
    Скачать отчёт DOCX
  </button>
</div>

            <button
              type="button"
              className="analyze-button new-analysis-button"
              onClick={startNewAnalysis}
            >
              <span>＋</span>
              Новый анализ
              <span className="button-arrow">→</span>
            </button>
          </section>
        )}
      </section>

      <footer className="footer">
        <span>MeetingAI © 2026</span>
        <span>Создано для продуктивных команд</span>
      </footer>
    </main>
  );
}

export default App;

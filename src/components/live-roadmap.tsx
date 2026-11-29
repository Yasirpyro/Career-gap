"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import type { Gap, Requirement, RoadmapTask } from "@/lib/schemas";
import { roadmapOutputSchema, routeErrorSchema } from "@/lib/schemas/routes";
import { resources } from "./sample";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

type PlanState =
  | { stage: "idle" | "loading" }
  | { stage: "error"; message: string }
  | { stage: "success"; tasks: RoadmapTask[] };
export function LiveRoadmap({
  hoursPerDay,
  gaps,
  requirements,
  initialRoadmap = [],
  onRoadmapChange,
}: {
  hoursPerDay: number;
  gaps: Gap[];
  requirements: Requirement[];
  initialRoadmap?: RoadmapTask[];
  onRoadmapChange?: (tasks: RoadmapTask[]) => void;
}) {
  const [plan, setPlan] = useState<PlanState>(() =>
    initialRoadmap.length
      ? { stage: "success", tasks: initialRoadmap }
      : { stage: "idle" },
  );
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  async function buildPlan() {
    if (request.current || gaps.length === 0) return;
    const controller = new AbortController();
    request.current = controller;
    setPlan({ stage: "loading" });
    onRoadmapChange?.([]);
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 65000);
    try {
      const response = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hoursPerDay,
          gaps: gaps.map((gap) => ({
            ...gap,
            name: requirements.find(
              (requirement) => requirement.id === gap.requirementId,
            )!.name,
          })),
        }),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (request.current !== controller) return;
      if (!response.ok) {
        const error = routeErrorSchema.safeParse(body);
        setPlan({
          stage: "error",
          message: error.success
            ? error.data.message
            : "The plan is unavailable. Please retry or explore the sample report.",
        });
        return;
      }
      const parsed = roadmapOutputSchema.safeParse(body);
      if (!parsed.success) {
        setPlan({
          stage: "error",
          message: "The plan response was incomplete. Please retry.",
        });
        return;
      }
      const tasks = parsed.data.roadmap;
      const days = Array.from({ length: 14 }, (_, index) => index + 1);
      const valid =
        days.every(
          (day) =>
            tasks.some((task) => task.day === day) &&
            tasks
              .filter((task) => task.day === day)
              .reduce((minutes, task) => minutes + task.durationMinutes, 0) <=
              hoursPerDay * 60,
        ) &&
        tasks.every(
          (task) =>
            task.resourceIds.every((id) =>
              resources.some((resource) => resource.id === id),
            ) &&
            task.requirementIds.every((id) =>
              gaps.some((gap) => gap.requirementId === id),
            ),
        );
      if (!valid) {
        setPlan({
          stage: "error",
          message:
            "The plan did not fit all 14 days, your daily budget, or the available resources. Please retry.",
        });
        return;
      }
      const nextTasks = [...tasks]
        .sort((a, b) => a.day - b.day)
        .map((task) => ({ ...task, completed: false }));
      setPlan({ stage: "success", tasks: nextTasks });
      onRoadmapChange?.(nextTasks);
    } catch {
      if (request.current !== controller) return;
      setPlan({
        stage: "error",
        message: timedOut
          ? "Building the plan took too long. Please retry."
          : "We couldn’t connect. Check your connection, then retry or view the sample report.",
      });
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }
  function toggleTask(index: number) {
    if (plan.stage !== "success") return;
    const tasks = plan.tasks.map((task, taskIndex) =>
      taskIndex === index ? { ...task, completed: !task.completed } : task,
    );
    setPlan({ stage: "success", tasks });
    onRoadmapChange?.(tasks);
  }
  const completed =
    plan.stage === "success"
      ? plan.tasks.filter((task) => task.completed).length
      : 0;
  return (
    <section className={styles.reportSection} aria-labelledby="live-plan-title">
      <div className={styles.sectionTop}>
        <div>
          <h3 id="live-plan-title">14 days. More to show.</h3>
          <p className="muted-copy">
            A focused plan within {hoursPerDay}{" "}
            {hoursPerDay === 1 ? "hour" : "hours"} per day.
          </p>
        </div>
        {gaps.length > 0 && plan.stage !== "success" && (
          <Button
            disabled={plan.stage === "loading"}
            onClick={() => void buildPlan()}
          >
            {plan.stage === "loading"
              ? "Building improvement plan"
              : "Build 14-day plan"}
          </Button>
        )}
      </div>
      {gaps.length === 0 && (
        <p className={styles.extractionScope}>
          No learning gaps need a plan right now. Review unknown evidence or
          eligibility requirements separately.
        </p>
      )}
      <div role="status" aria-live="polite" className={styles.extractionStatus}>
        {plan.stage === "loading" ? (
          <>
            <LoaderCircle
              size={16}
              className={styles.extractionSpinner}
              aria-hidden="true"
            />
            Building improvement plan
          </>
        ) : plan.stage === "success" ? (
          `${completed} of ${plan.tasks.length} tasks completed.`
        ) : (
          ""
        )}
      </div>
      {plan.stage === "error" && (
        <div role="alert" className={styles.extractionError}>
          <h3>Your improvement plan couldn’t be built</h3>
          <p>{plan.message}</p>
          <div className={styles.extractionErrorActions}>
            <Button onClick={() => void buildPlan()}>
              Retry improvement plan
            </Button>
            <Button asChild variant="secondary">
              <Link href="/report">
                View sample report <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
        </div>
      )}
      {plan.stage === "success" && (
        <div className={`surface ${styles.roadmap}`}>
          {Array.from({ length: 14 }, (_, index) => index + 1).map((day) => (
            <details className={styles.roadmapDay} key={day}>
              <summary>
                <span className={styles.dayLabel}>Day {day}</span>
                <span>
                  {plan.tasks
                    .filter((task) => task.day === day)
                    .map((task) => task.title)
                    .join(" · ")}
                </span>
                <span className={styles.duration}>
                  {plan.tasks
                    .filter((task) => task.day === day)
                    .reduce(
                      (minutes, task) => minutes + task.durationMinutes,
                      0,
                    )}{" "}
                  min
                </span>
                <ArrowUpRight size={16} />
              </summary>
              <div className={styles.taskBody}>
                {plan.tasks.map(
                  (task, index) =>
                    task.day === day && (
                      <article className={styles.livePlanTask} key={index}>
                        <label className={styles.taskCheckbox}>
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => toggleTask(index)}
                          />
                          <span className={styles.printTaskStatus}>
                            {task.completed ? "Completed:" : "To do:"}
                          </span>{" "}
                          Complete {task.title}
                        </label>
                        <p>
                          <strong>Objective:</strong> {task.objective}
                        </p>
                        <p>{task.activity}</p>
                        <p>
                          <strong>Deliverable:</strong> {task.deliverable}
                        </p>
                        <div className={styles.resourceLinks}>
                          {task.resourceIds.map((id) => {
                            const resource = resources.find(
                              (item) => item.id === id,
                            )!;
                            return (
                              <a
                                key={id}
                                href={resource.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {resource.title}
                                <ArrowUpRight size={14} />
                                <span className="sr-only">
                                  {" "}
                                  (opens in a new tab)
                                </span>
                              </a>
                            );
                          })}
                          {task.searchQuery && (
                            <a
                              href={`https://www.google.com/search?q=${encodeURIComponent(task.searchQuery)}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Search free learning resources
                              <ArrowUpRight size={14} />
                              <span className="sr-only">
                                {" "}
                                (opens in a new tab)
                              </span>
                            </a>
                          )}
                        </div>
                      </article>
                    ),
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

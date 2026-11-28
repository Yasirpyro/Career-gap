"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { inputSchema } from "@/lib/schemas";
import { sample } from "./sample";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

export function InputForm() {
  const [cvText, setCvText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [hoursPerDay, setHours] = useState(2);
  const [checked, setChecked] = useState(false);
  const valid = inputSchema.safeParse({
    cvText,
    jobDescription,
    hoursPerDay,
  }).success;
  const fields = [
    {
      id: "cv",
      title: "Your CV",
      value: cvText,
      setter: setCvText,
      placeholder:
        "Paste your CV here. Include your education, projects, skills and experience.",
    },
    {
      id: "job",
      title: "Target Job",
      value: jobDescription,
      setter: setJobDescription,
      placeholder:
        "Paste the complete job description. Include required skills, qualifications and preferred experience.",
    },
  ];
  function tryExample() {
    setCvText(sample.cvText);
    setJobDescription(sample.jobDescription);
    setHours(sample.hoursPerDay);
    setChecked(false);
  }
  return (
    <>
      <div className={styles.sectionTop}>
        <div>
          <h1 className="page-heading">
            A little context.
            <br />A clearer next step.
          </h1>
          <p className="muted-copy">
            Bring your experience and the opportunity you have in mind.
          </p>
        </div>
        <Button variant="secondary" onClick={tryExample}>
          Fill example <FileText size={16} />
        </Button>
      </div>
      <div className={styles.notice}>
        <strong>You’re exploring the foundation preview.</strong>
        <p>
          Custom analysis is planned. You can check your input or explore the
          complete sample report today.
        </p>
        <Link href="/report" className={styles.textLink}>
          Try example report <ArrowUpRight size={16} />
        </Link>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
        }}
      >
        <div className={styles.inputGrid}>
          {fields.map((field) => {
            const invalid =
              field.value.length > 0 &&
              (field.value.trim().length < 200 || field.value.length > 12000);
            return (
              <section
                className={`surface ${styles.inputPanel}`}
                key={field.id}
              >
                <label className={styles.fieldLabel} htmlFor={field.id}>
                  {field.title}
                </label>
                <textarea
                  id={field.id}
                  className="text-field"
                  value={field.value}
                  onChange={(event) => {
                    field.setter(event.target.value);
                    setChecked(false);
                  }}
                  placeholder={field.placeholder}
                  maxLength={12000}
                  aria-describedby={`${field.id}-help`}
                  aria-invalid={invalid}
                  required
                  minLength={200}
                />
                <div
                  id={`${field.id}-help`}
                  className={`${styles.fieldHelp} ${invalid ? styles.fieldError : ""}`}
                >
                  <span>
                    {invalid
                      ? "Add at least 200 characters."
                      : "200–12,000 characters"}
                  </span>
                  <span className="numeric">
                    {field.value.length.toLocaleString()} / 12,000
                  </span>
                </div>
              </section>
            );
          })}
        </div>
        <div className={styles.formBottom}>
          <label className={styles.hoursLabel} htmlFor="hours">
            Daily learning time
            <select
              id="hours"
              className="text-field"
              value={hoursPerDay}
              onChange={(event) => setHours(Number(event.target.value))}
            >
              {[1, 2, 3, 4].map((hours) => (
                <option key={hours} value={hours}>
                  {hours} {hours === 1 ? "hour" : "hours"} per day
                </option>
              ))}
            </select>
          </label>
          <div className={styles.submitArea}>
            <p className="muted-copy">
              Both text fields need at least 200 characters.
            </p>
            <Button disabled={!valid} type="submit">
              Check my input <ArrowUpRight size={17} />
            </Button>
          </div>
        </div>
        {checked && (
          <p role="status" className={styles.notice}>
            Your input meets the format requirements. Custom analysis will be
            available in a later sprint.{" "}
            <Link href="/report">View sample report</Link>.
          </p>
        )}
      </form>
      <p className={styles.privacy}>
        This preview sends nothing to Gemini and saves no CV text. Planned
        analysis sends your CV and job description to Gemini. Reports will stay
        in this browser.
      </p>
    </>
  );
}

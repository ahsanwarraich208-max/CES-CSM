"use server";

import { revalidatePath } from "next/cache";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import type { FormState } from "@/lib/form-state";

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function submitApplication(_previousState: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  const email = readText(formData, "email");
  const studentId = readText(formData, "studentId");
  const education = readText(formData, "education");
  const department = readText(formData, "department");
  const semester = readText(formData, "semester");
  const message = readText(formData, "motivation");
  if (!name || !studentId || !email || !education || !department || !semester || !message) return { status: "error", message: "Please complete all required fields." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "error", message: "Please enter a valid email address." };
  if (name.length > 120 || studentId.length > 80 || email.length > 254 || education.length > 120 || department.length > 120 || semester.length > 40 || message.length > 5000) return { status: "error", message: "One or more fields are too long." };
  if (!isDatabaseConfigured()) {
    return { status: "error", message: "Application delivery is not configured yet. Please contact the society directly." };
  }

  await prisma.submission.create({
    data: {
      type: "MEMBERSHIP",
      name,
      email,
      studentId,
      education,
      department,
      semester,
      message,
    },
  });
  revalidatePath("/admin");
  return {
    status: "success",
    message: "Thank you for your interest. The CES team will be in touch.",
  };
}

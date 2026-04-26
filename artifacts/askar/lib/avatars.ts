export function ageEmoji(age: number, gender: "male" | "female"): string {
  if (age < 8) return "👶";
  if (age < 16) return gender === "male" ? "🧒" : "👧";
  if (age >= 60) return gender === "male" ? "👴" : "👵";
  return gender === "male" ? "🧔" : "👩";
}

export function ageStage(age: number): "baby" | "youth" | "old" {
  if (age < 8) return "baby";
  if (age >= 60) return "old";
  return "youth";
}

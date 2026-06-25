import libraryJson from "../../content/challenges.json";
import type { Challenge, ChallengeLibrary } from "@/domain/types";

const library = libraryJson as ChallengeLibrary;

export function getChallengeLibrary(): ChallengeLibrary {
  return library;
}

export function getChallenges(): Challenge[] {
  return [...library.challenges]
    .filter((challenge) => challenge.status === "launch")
    .sort((a, b) => a.sequence - b.sequence);
}

export function getChallengeById(challengeId: string): Challenge | undefined {
  return getChallenges().find((challenge) => challenge.id === challengeId);
}

export function getChallengeBySequence(sequence: number): Challenge | undefined {
  return getChallenges().find((challenge) => challenge.sequence === sequence);
}

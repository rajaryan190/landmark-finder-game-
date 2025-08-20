import React from "react";
import { LandmarkData } from "../types";
import { ActiveHint } from "./Game";
import {
  MapPin,
  Flag,
  Globe2,
  Languages,
  MapPinned as NeighborsIcon,
} from "lucide-react";

interface LandmarkProps {
  landmark: LandmarkData;
  feedback: { status: "correct" | "incorrect" | null; message: string };
  activeHint: ActiveHint | null;
}

const HintIconDisplay: React.FC<{ category: ActiveHint["category"] }> = ({
  category,
}) => {
  switch (category) {
    case "flag":
      return <Flag size={18} className="mr-2 text-blue-400 shrink-0" />;
    case "continent":
      return <Globe2 size={18} className="mr-2 text-green-400 shrink-0" />;
    case "neighbors":
      return (
        <NeighborsIcon size={18} className="mr-2 text-purple-400 shrink-0" />
      );
    case "language":
      return <Languages size={18} className="mr-2 text-red-400 shrink-0" />;
    default:
      return null;
  }
};

export const Landmark: React.FC<LandmarkProps> = ({
  landmark,
  feedback,
  activeHint,
}) => {
  let feedbackClasses = "";
  let feedbackAnimation = "";

  if (feedback.status === "correct") {
    feedbackClasses = "bg-green-500/20 border-green-500 text-green-300";
  } else if (feedback.status === "incorrect") {
    feedbackClasses = "bg-red-500/20 border-red-500 text-red-300";
    feedbackAnimation = "animate-shake"; // Apply shake animation on incorrect
  }

  return (
    <div className={`relative flex flex-col h-full ${feedbackAnimation}`}>
      <div className="relative overflow-hidden rounded-lg h-[200px] md:h-[300px] bg-gray-700">
        <img
          src={landmark.imageUrl}
          alt={`Landmark: ${landmark.landmark}`}
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
          <div className="flex items-center text-white">
            <MapPin size={20} className="mr-2" />
            <h3 className="text-xl font-semibold">{landmark.landmark}</h3>
          </div>
        </div>
      </div>

      <div className="mt-1 flex-grow flex flex-col">
        <h3 className="text-l font-semibold text-slate-100 ">
          Which country is this landmark in?
        </h3>

        <div className="flex-grow min-h-[10px]">
          {" "}
          {/* Give a min-height to prevent layout shift */}
          {activeHint && (
            <div className="mt-1 p-3 border border-blue-400/50 bg-blue-500/10 rounded-lg transition-all duration-300 animate-fade-in">
              <div className="flex items mb-1">
                <HintIconDisplay category={activeHint.category} />
                <strong className="text-blue-300">
                  Hint:{" "}
                  {activeHint.category.charAt(0).toUpperCase() +
                    activeHint.category.slice(1)}
                </strong>
              </div>
              {activeHint.imageUrl && (
                <img
                  src={activeHint.imageUrl}
                  alt={`${activeHint.category} hint`}
                  className="my-2 h-10 border border-gray-600"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                
              )}
              <p className="text-sm text-slate-300 pl-7">{activeHint.text}</p>
            </div>
          )}
          {feedback.message && !activeHint && (
            <div
              className={`mt-4 p-3 border rounded-lg ${feedbackClasses} transition-all duration-300 animate-fade-in font-semibold`}
            >
              {feedback.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

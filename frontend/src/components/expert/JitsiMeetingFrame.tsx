"use client";

import React from "react";
import { ExternalLink } from "lucide-react";

interface JitsiMeetingFrameProps {
  jitsiDomain: string;
  videoRoomId: string;
  displayName: string;
  openInNewTabLabel: string;
}

export function JitsiMeetingFrame({
  jitsiDomain,
  videoRoomId,
  displayName,
  openInNewTabLabel,
}: JitsiMeetingFrameProps) {
  const encodedName = encodeURIComponent(displayName);
  const roomUrl = `https://${jitsiDomain}/${encodeURIComponent(videoRoomId)}`;
  const iframeSrc = `${roomUrl}#userInfo.displayName="${encodedName}"&config.prejoinPageEnabled=false&config.startWithAudioMuted=false`;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm">
        <iframe
          src={iframeSrc}
          title={`AgriTrack Video Room ${videoRoomId}`}
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          className="h-[62vh] min-h-[420px] w-full border-0"
        />
      </div>

      <div className="flex justify-end">
        <a
          href={roomUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {openInNewTabLabel}
        </a>
      </div>
    </div>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import ConnectDriveCard from "./ConnectDriveCard";
import DriveBrowser from "./DriveBrowser";

interface Props {
  role: string;
  initialStatus: {
    connected: boolean;
    accountEmail: string | null;
    connectedAt: string | null;
    connectedByName: string | null;
  };
}

export default function DriveClient({ role, initialStatus }: Props) {
  const params = useSearchParams();
  const errorParam = params.get("error");

  if (!initialStatus.connected) {
    return <ConnectDriveCard canConnect={role === "ADMIN"} errorParam={errorParam} />;
  }

  return (
    <DriveBrowser
      role={role}
      accountEmail={initialStatus.accountEmail}
      connectedByName={initialStatus.connectedByName}
    />
  );
}

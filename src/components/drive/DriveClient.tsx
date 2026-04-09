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
  const errorDetail = params.get("detail");
  const initialFolderId = params.get("folderId");
  const initialFileId = params.get("fileId");

  if (!initialStatus.connected) {
    return (
      <ConnectDriveCard
        canConnect={role === "ADMIN"}
        errorParam={errorParam}
        errorDetail={errorDetail}
      />
    );
  }

  return (
    <DriveBrowser
      role={role}
      accountEmail={initialStatus.accountEmail}
      connectedByName={initialStatus.connectedByName}
      initialFolderId={initialFolderId}
      initialFileId={initialFileId}
    />
  );
}

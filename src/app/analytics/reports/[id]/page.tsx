"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ReportBuilder } from "@/components/analytics/report-builder";

export default function EditManagementReportPage(): React.JSX.Element {
  const params = useParams<{ id: string }>();
  const reportId = typeof params?.id === "string" ? params.id : undefined;

  return <ReportBuilder reportId={reportId} />;
}

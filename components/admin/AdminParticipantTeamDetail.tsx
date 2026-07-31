"use client";

import {
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Divider,
  Popconfirm,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { apiFetchClient, apiFetchRawClient } from "@/lib/api/apiFetch.client";
import { useContest } from "@/lib/queries/useContest";

type Stage = "prelim" | "final";

type TeamMember = {
  id?: number | string;
  user_id?: number | string;
  name?: string | null;
  display_name?: string | null;
  email?: string | null;
  phone?: string | null;
  school?: string | null;
  department?: string | null;
  major?: string | null;
  is_leader?: boolean | null;
  role?: string | null;
  certificate_type?: string | null;
  certificate_status?: string | null;
  certificate_url?: string | null;
  certificate_file_url?: string | null;
  certificate_download_url?: string | null;
};

type TeamDetail = {
  team_id: number;
  team_name: string;
  stage: Stage;
  created_at?: string | null;
  member_count?: number | null;
  max_members?: number | null;
  leader_display_name?: string | null;
  leader_name?: string | null;
  leader_phone?: string | null;
  leader_email?: string | null;
  members?: TeamMember[];
  team?: Partial<TeamDetail>;
};

function normalizeDetail(payload: TeamDetail): TeamDetail {
  const team = payload.team ?? {};
  return {
    ...payload,
    ...team,
    members: payload.members ?? team.members ?? [],
  } as TeamDetail;
}

function getMemberName(member: TeamMember) {
  return member.display_name || member.name || "-";
}

function getCertificateUrl(member: TeamMember) {
  return (
    member.certificate_download_url ||
    member.certificate_file_url ||
    member.certificate_url ||
    null
  );
}

function certificateTag(member: TeamMember) {
  const status = member.certificate_status;
  const type = member.certificate_type || "증명서";

  if (!getCertificateUrl(member) && !status) return <Tag color="red">미제출</Tag>;
  if (status === "missing" || status === "MISSING") return <Tag color="red">미제출</Tag>;
  if (type.includes("휴학")) return <Tag color="gold">휴학증명서</Tag>;
  return <Tag color="green">재학증명서</Tag>;
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

async function apiGetTeam(contestId: string, teamId: string) {
  const data = await apiFetchClient<TeamDetail>(
    `/api/proxy/admin/contests/${contestId}/teams/${teamId}`,
    { method: "GET" }
  );

  return normalizeDetail(data);
}

async function apiPromote(contestId: string, teamId: string) {
  return apiFetchClient(`/api/proxy/admin/contests/${contestId}/teams/${teamId}/promote`, {
    method: "POST",
  });
}

async function apiDemote(contestId: string, teamId: string) {
  return apiFetchClient(`/api/proxy/admin/contests/${contestId}/teams/${teamId}/demote`, {
    method: "POST",
  });
}

async function apiDelete(contestId: string, teamId: string) {
  return apiFetchClient(`/api/proxy/admin/contests/${contestId}/teams/${teamId}`, {
    method: "DELETE",
  });
}

function sanitizeFilenamePart(value: string) {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_");
}

function getKoreanDateFilenamePart(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}년${pad(date.getMonth() + 1)}월${pad(
    date.getDate()
  )}일`;
}

async function downloadCertificates(
  contestId: string,
  contestSlug: string,
  teamId: string,
  teamName: string
) {
  const res = await apiFetchRawClient(
    `/api/proxy/admin/contests/${contestId}/teams/${teamId}/certificates.zip`,
    { method: "GET" }
  );

  if (!res.ok) {
    const contentType = res.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);
    throw new Error(
      payload?.detail || payload?.message || payload || "증명서 다운로드 실패"
    );
  }

  const blob = await res.blob();
  const signature = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  const isZip =
    signature[0] === 0x50 &&
    signature[1] === 0x4b &&
    [0x03, 0x05, 0x07].includes(signature[2]);
  if (!isZip) {
    const detail = await blob.text().catch(() => "");
    throw new Error(detail || "서버가 올바른 ZIP 파일을 반환하지 않았습니다.");
  }
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = [
    `contest_${sanitizeFilenamePart(contestId)}`,
    sanitizeFilenamePart(contestSlug),
    `team${sanitizeFilenamePart(teamId)}`,
    sanitizeFilenamePart(teamName),
    "certificates",
    getKoreanDateFilenamePart(),
  ].join("_") + ".zip";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default function AdminParticipantTeamDetail() {
  const { message } = App.useApp();
  const params = useParams<{ id: string; teamId: string }>();
  const router = useRouter();
  const contestId = params.id;
  const teamId = params.teamId;
  const { data: contest } = useContest(Number(contestId));

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [certificateDownloading, setCertificateDownloading] = useState(false);
  const [team, setTeam] = useState<TeamDetail | null>(null);

  const members = useMemo(() => team?.members ?? [], [team]);
  const leader = useMemo(
    () => members.find((member) => member.is_leader || member.role === "leader") ?? members[0],
    [members]
  );

  const load = async () => {
    setLoading(true);
    try {
      setTeam(await apiGetTeam(contestId, teamId));
    } catch (error) {
      message.error(error instanceof Error ? error.message : "참가팀 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contestId, teamId]);

  const runAction = async (action: "promote" | "demote" | "delete") => {
    setActionLoading(true);
    try {
      if (action === "promote") await apiPromote(contestId, teamId);
      if (action === "demote") await apiDemote(contestId, teamId);
      if (action === "delete") await apiDelete(contestId, teamId);

      if (action === "delete") {
        message.success("참가팀을 삭제했습니다.");
        router.replace(`/admin/contests/${contestId}?tab=participants`);
        return;
      }

      message.success(action === "promote" ? "본선 진출자로 승격했습니다." : "예선 참가자로 강등했습니다.");
      await load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "작업에 실패했습니다.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <Skeleton active paragraph={{ rows: 10 }} />;
  }

  if (!team) {
    return <Card>참가팀 정보를 찾을 수 없습니다.</Card>;
  }

  return (
    <Space orientation="vertical" size={20} style={{ width: "100%" }}>
      <Space size={8} wrap>
        <Button icon={<ArrowLeftOutlined />} onClick={() => router.push(`/admin/contests/${contestId}?tab=participants`)}>
          참가자 목록
        </Button>
        <Typography.Text type="secondary">/ 참가자 / {team.team_name}</Typography.Text>
      </Space>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Typography.Title level={2} style={{ margin: 0 }}>
          {team.team_name}
        </Typography.Title>
        <Tag>#{String(team.team_id ?? teamId).padStart(2, "0")}</Tag>
        {team.stage === "final" ? <Tag color="blue">본선 진출</Tag> : <Tag>예선</Tag>}
      </div>
      <Typography.Text type="secondary">
        {formatDate(team.created_at)} 가입 · 팀원 {team.member_count ?? members.length}명
      </Typography.Text>

      <Card title="팀 정보">
        <Descriptions column={2}>
          <Descriptions.Item label="팀명">{team.team_name}</Descriptions.Item>
          <Descriptions.Item label="팀장">
            {team.leader_display_name || team.leader_name || (leader ? getMemberName(leader) : "-")}
          </Descriptions.Item>
          <Descriptions.Item label="대표 연락처">
            {team.leader_phone || leader?.phone || "-"}
          </Descriptions.Item>
          <Descriptions.Item label="대표 이메일">
            {team.leader_email || leader?.email || "-"}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          팀원 ({members.length}명)
        </Typography.Title>
        <Button
          icon={<DownloadOutlined />}
          loading={certificateDownloading}
          disabled={certificateDownloading}
          onClick={async () => {
            setCertificateDownloading(true);
            try {
              await downloadCertificates(
                contestId,
                contest?.slug ?? `contest-${contestId}`,
                teamId,
                team.team_name
              );
              message.success("증명서 ZIP 다운로드를 시작했습니다.");
            } catch (error) {
              message.error(error instanceof Error ? error.message : "증명서 다운로드 실패");
            } finally {
              setCertificateDownloading(false);
            }
          }}
        >
          증명서 전체 다운로드
        </Button>
      </div>

      {members.map((member, index) => {
        const certificateUrl = getCertificateUrl(member);
        const memberKey = member.id ?? member.user_id ?? `${member.email}-${index}`;
        const school = [member.school, member.department || member.major].filter(Boolean).join(" ");

        return (
          <Card key={memberKey}>
            <Space orientation="vertical" size={16} style={{ width: "100%" }}>
              <Space size={16} align="start">
                <Avatar size={56}>{getMemberName(member).slice(0, 2)}</Avatar>
                <Space orientation="vertical" size={2}>
                  <Space size={8} wrap>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                      {getMemberName(member)}
                    </Typography.Title>
                    {member.is_leader || member.role === "leader" ? <Tag color="blue">팀장</Tag> : null}
                  </Space>
                  <Typography.Text type="secondary">{member.school || "-"}</Typography.Text>
                </Space>
              </Space>

              <Divider style={{ margin: 0 }} />

              <Descriptions column={2}>
                <Descriptions.Item label="전화번호">{member.phone || "-"}</Descriptions.Item>
                <Descriptions.Item label="이메일">{member.email || "-"}</Descriptions.Item>
                <Descriptions.Item label="학교">{school || "-"}</Descriptions.Item>
                <Descriptions.Item label="증명서">
                  <Space size={8}>
                    {certificateTag(member)}
                    {certificateUrl ? (
                      <Button
                        type="link"
                        icon={<EyeOutlined />}
                        href={certificateUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ padding: 0 }}
                      >
                        보기
                      </Button>
                    ) : null}
                  </Space>
                </Descriptions.Item>
              </Descriptions>
            </Space>
          </Card>
        );
      })}

      <Card
        title={<Typography.Text type="danger">위험 작업</Typography.Text>}
        style={{ borderColor: "#ff7875" }}
      >
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
            <Space orientation="vertical" size={2}>
              <Typography.Text strong>{team.stage === "final" ? "예선으로 강등" : "본선으로 승격"}</Typography.Text>
              <Typography.Text type="secondary">
                참가팀의 진행 상태를 변경합니다.
              </Typography.Text>
            </Space>
            <Popconfirm
              title={team.stage === "final" ? "예선 참가자로 강등할까요?" : "본선 진출자로 승격할까요?"}
              okText={team.stage === "final" ? "강등" : "승격"}
              cancelText="취소"
              onConfirm={() => runAction(team.stage === "final" ? "demote" : "promote")}
            >
              <Button loading={actionLoading} danger={team.stage === "final"}>
                {team.stage === "final" ? "강등" : "승격"}
              </Button>
            </Popconfirm>
          </div>

          <Divider style={{ margin: 0 }} />

          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
            <Space orientation="vertical" size={2}>
              <Typography.Text strong>참가자 삭제</Typography.Text>
              <Typography.Text type="secondary">
                팀과 팀원 정보, 증명서, 제출 내역이 삭제될 수 있습니다. 이 작업은 되돌릴 수 없습니다.
              </Typography.Text>
            </Space>
            <Popconfirm
              title="참가팀을 삭제할까요?"
              description="이 작업은 되돌릴 수 없습니다."
              okText="삭제"
              cancelText="취소"
              okButtonProps={{ danger: true }}
              onConfirm={() => runAction("delete")}
            >
              <Button danger type="primary" icon={<DeleteOutlined />} loading={actionLoading}>
                삭제
              </Button>
            </Popconfirm>
          </div>
        </Space>
      </Card>
    </Space>
  );
}

import AppShell from "@/components/layout/AppShell";

export default function HomePage() {
  return (
    <AppShell>
      {/* Banner */}
      <section className="banner">Banner</section>

      {/* Two Boxes */}
      <section className="grid2">
        <div className="boxCard">진행중인 경진대회</div>
        <div className="boxCard">공지사항</div>
      </section>
    </AppShell>
  );
}
import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { TaskBoard, type TaskCard } from "@/components/app/TaskColumn";
import { NewTaskForm } from "@/components/app/NewTaskForm";

export default async function TasksPage() {
  const ctx = await getTenantContext();
  const canWrite = can(ctx.role, "task.write");

  const tasks = await prisma.task.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { createdAt: "desc" },
  });

  const data: TaskCard[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate?.toISOString() ?? null,
    createdByAi: t.createdByAi,
  }));

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Work items — many created automatically by AI from your inbox."
        action={canWrite ? <NewTaskForm /> : undefined}
      />
      <TaskBoard tasks={data} canWrite={canWrite} />
    </div>
  );
}

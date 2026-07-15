import { OrganizationWidget } from "../../components/organization-widget";

export default function OrganizationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <OrganizationWidget slug={(params as unknown as { slug: string }).slug} />
  );
}

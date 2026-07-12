import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { Badge } from "@/components/ui/Badge";
import { Chips } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { ListRow } from "@/components/ui/ListRow";
import { SearchBar } from "@/components/ui/SearchBar";
import { Sheet } from "@/components/ui/Sheet";
import { formatCurrency, formatDate, relativeDay } from "@/lib/format";
import { actions, outstandingForMember, trainerById, useStore, type MemberStatus } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Frozen", value: "frozen" }
];

const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Frozen", value: "frozen" }
];

export function MemberDirectory({ editable = true }: { editable?: boolean }) {
  const members = useStore((s) => s.members);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  // local edit form state
  const editing = members.find((m) => m.id === editingId) ?? null;
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState("");
  const [memberStatus, setMemberStatus] = useState<MemberStatus>("active");

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const matchesQuery = m.name.toLowerCase().includes(query.toLowerCase()) || m.phone.includes(query);
      const matchesStatus = status === "all" || m.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [members, query, status]);

  function open(memberId: string) {
    const member = members.find((m) => m.id === memberId);
    if (!member) return;
    setEditingId(memberId);
    setPhone(member.phone);
    setPlan(member.membershipType);
    setMemberStatus(member.status);
  }

  function save() {
    if (editingId) actions.updateMember(editingId, { phone, membershipType: plan, status: memberStatus });
    setEditingId(null);
  }

  return (
    <View style={styles.wrap}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search by name or phone" />
      <Chips options={STATUS_FILTERS} value={status} onChange={setStatus} />

      <Text style={styles.count}>{filtered.length} members</Text>

      <View style={styles.list}>
        {filtered.length === 0 ? (
          <EmptyState icon="people-outline" title="No members" body="Try a different search or filter." />
        ) : (
          filtered.map((member) => {
            const trainer = trainerById(member.trainerId);
            const due = outstandingForMember(member.id);
            return (
              <ListRow
                key={member.id}
                avatarName={member.name}
                title={member.name}
                subtitle={`${member.membershipType} · ${trainer ? trainer.name : "No trainer"} · seen ${relativeDay(member.lastCheckIn)}`}
                onPress={editable ? () => open(member.id) : undefined}
                right={
                  <View style={styles.rowRight}>
                    <Badge label={member.status} />
                    {due > 0 ? <Text style={styles.due}>{formatCurrency(due)} due</Text> : null}
                  </View>
                }
              />
            );
          })
        )}
      </View>

      <Sheet visible={!!editing} title={editing ? editing.name : ""} onClose={() => setEditingId(null)}>
        {editing ? (
          <>
            <Text style={styles.meta}>Joined {formatDate(editing.joinDate)} · {editing.email}</Text>
            <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <FormField label="Membership plan" value={plan} onChangeText={setPlan} autoCapitalize="words" />
            <View>
              <Text style={styles.label}>Status</Text>
              <Chips options={STATUS_OPTIONS} value={memberStatus} onChange={(v) => setMemberStatus(v as MemberStatus)} />
            </View>
            <AppButton icon="save-outline" label="Save changes" onPress={save} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  count: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700"
  },
  list: { gap: spacing.sm },
  rowRight: { alignItems: "flex-end", gap: 4 },
  due: {
    color: colors.red,
    fontSize: 11,
    fontWeight: "800"
  },
  meta: {
    color: colors.muted,
    fontSize: 13
  },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginBottom: 6,
    textTransform: "uppercase"
  }
});

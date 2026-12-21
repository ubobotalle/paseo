import { useCallback, useEffect, useMemo, useState } from "react";
import { Text } from "react-native";
import { useTranslation } from "react-i18next";
import { AdaptiveModalSheet } from "@/components/adaptive-modal-sheet";
import { SettingsCard, SettingsSwitch } from "@/components/settings";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useHostRuntimeClient } from "@/runtime/host-runtime";
import type { DeviceView } from "./model";

export function DeviceProjectsSheet({
  serverId,
  device,
  onClose,
}: {
  serverId: string;
  device: DeviceView;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const client = useHostRuntimeClient(serverId);
  const [projects, setProjects] = useState<{ projectId: string; name: string }[] | null>(null);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) return;
    let active = true;
    async function load() {
      if (!client) return;
      try {
        const [directory, policy] = await Promise.all([
          client.listProjects(),
          client.getDeviceProjectAccess(device.credentialId),
        ]);
        if (!active) return;
        setProjects(
          directory.projects.map((project) => ({
            projectId: project.projectId,
            name: project.projectCustomName || project.projectDisplayName,
          })),
        );
        setSelected(policy.projectIds);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [client, device.credentialId]);

  const save = useCallback(async () => {
    if (!client || saving || projects === null) return;
    setSaving(true);
    setError(null);
    try {
      await client.setDeviceProjectAccess(device.credentialId, selected);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setSaving(false);
    }
  }, [client, device.credentialId, onClose, projects, saving, selected]);

  const onSave = useCallback(() => void save(), [save]);
  const header = useMemo(
    () => ({ title: t("devices.access.projectAccess"), subtitle: device.label }),
    [device.label, t],
  );
  const footer = useMemo(
    () => (
      <Button disabled={saving || projects === null} onPress={onSave}>
        {t("common.actions.save")}
      </Button>
    ),
    [onSave, projects, saving, t],
  );
  const toggleRestriction = useCallback((restricted: boolean) => {
    setSelected(restricted ? [] : null);
  }, []);
  const toggleProject = useCallback((projectId: string, checked: boolean) => {
    setSelected((current) =>
      checked ? [...(current ?? []), projectId] : (current ?? []).filter((id) => id !== projectId),
    );
  }, []);

  return (
    <AdaptiveModalSheet
      visible
      header={header}
      onClose={onClose}
      dismissible={!saving}
      footer={footer}
      testID="device-project-access-sheet"
    >
      <Text>{t("devices.access.projectAccessHint")}</Text>
      {error ? <Alert size="sm" variant="error" description={error} /> : null}
      {projects === null ? (
        <Text>{t("devices.access.loading")}</Text>
      ) : (
        <SettingsCard>
          <SettingsSwitch
            label={t("devices.access.projectAccessSelected")}
            hint={selected === null ? t("devices.access.projectAccessAll") : undefined}
            value={selected !== null}
            onValueChange={toggleRestriction}
            disabled={saving}
          />
          {selected !== null
            ? projects.map(({ projectId, name }) => (
                <ProjectAccessChoice
                  key={projectId}
                  id={projectId}
                  name={name}
                  selected={selected.includes(projectId)}
                  disabled={saving}
                  onChange={toggleProject}
                />
              ))
            : null}
        </SettingsCard>
      )}
    </AdaptiveModalSheet>
  );
}

function ProjectAccessChoice({
  id,
  name,
  selected,
  disabled,
  onChange,
}: {
  id: string;
  name: string;
  selected: boolean;
  disabled: boolean;
  onChange: (id: string, selected: boolean) => void;
}) {
  const onValueChange = useCallback((checked: boolean) => onChange(id, checked), [id, onChange]);
  return (
    <SettingsSwitch
      label={name}
      value={selected}
      onValueChange={onValueChange}
      disabled={disabled}
      testID={`device-project-choice-${id}`}
    />
  );
}

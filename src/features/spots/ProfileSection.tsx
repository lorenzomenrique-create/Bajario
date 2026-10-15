import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { AppButton, AppCard, AppInput, AppText, ErrorState, LoadingState } from '../../components/ui';
import { deleteProfile, listProfiles, parseProfile, profileDraft, saveProfile, type ProfileDraft } from '../../data/profiles';
import type { BreakProfile } from '../../types/domain';
import { Choice, QualityBadge, unit } from '../observations/components';
import { qualities, tides } from '../observations/model';

export function ProfileSection({ spotId }: { spotId: string }) {
  const db = useSQLiteContext();
  const [profiles, setProfiles] = useState<BreakProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<ProfileDraft>(() => profileDraft());
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const reload = () => setRevision((n) => n + 1);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      void revision;
      listProfiles(db, spotId)
        .then((rows) => {
          if (active) {
            setProfiles(rows);
            setError('');
          }
        })
        .catch(() => {
          if (active) setError('No se pudieron cargar los perfiles de esta ola.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [db, spotId, revision]),
  );

  function openNew() {
    const next = profileDraft();
    setDraft(next);
    setInitialSnapshot(JSON.stringify(next));
    setFormError('');
    setEditingId('new');
  }

  function openEdit(item: BreakProfile) {
    const next = profileDraft(item);
    setDraft(next);
    setInitialSnapshot(JSON.stringify(next));
    setFormError('');
    setEditingId(item.id);
  }

  function cancelForm() {
    if (JSON.stringify(draft) !== initialSnapshot) {
      Alert.alert('¿Descartar los cambios del perfil?', 'El perfil todavía no se ha guardado.', [
        { text: 'Seguir editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => setEditingId(null) },
      ]);
      return;
    }
    setEditingId(null);
  }

  async function submitForm() {
    if (saving) return;
    setSaving(true);
    setFormError('');
    try {
      const parsed = parseProfile(draft);
      const isNew = editingId === 'new';
      const id = isNew || !editingId ? randomUUID() : editingId;
      await saveProfile(db, { id, spotId, ...parsed }, !isNew);
      setEditingId(null);
      reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: BreakProfile) {
    Alert.alert('¿Eliminar este perfil?', `Se eliminará «${item.title}» de esta ola.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar perfil',
        style: 'destructive',
        onPress: () => {
          deleteProfile(db, item.id)
            .then(() => {
              if (editingId === item.id) setEditingId(null);
              reload();
            })
            .catch(() => Alert.alert('No se pudo eliminar', 'Vuelve a intentarlo.'));
        },
      },
    ]);
  }

  const field = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <View style={{ gap: 16 }}>
      <AppText title>Perfiles de rompiente</AppText>
      <AppText muted>
        Tus referencias personales sobre cuándo funciona esta ola. Son independientes de tus registros de jornadas.
      </AppText>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} retry={reload} />
      ) : profiles.length === 0 && !editingId ? (
        <AppCard>
          <AppText muted>Aún no has definido perfiles para esta ola.</AppText>
        </AppCard>
      ) : (
        profiles.map((p) => (
          <AppCard key={p.id}>
            <AppText title>{p.title}</AppText>
            <QualityBadge quality={p.expectedQuality} />
            <AppText muted>
              Dirección:{' '}
              {p.directionFrom !== null && p.directionTo !== null
                ? `${p.directionFrom.toLocaleString('es-ES')}° a ${p.directionTo.toLocaleString('es-ES')}°`
                : 'Sin dato'}{' '}
              · Altura: {unit(p.minHeightM, 'm')} – {unit(p.maxHeightM, 'm')}
            </AppText>
            <AppText muted>
              Viento máx.: {unit(p.maxWindKmh, 'km/h')} · Marea:{' '}
              {p.tidePhase === 'desconocida' ? 'Sin dato' : p.tidePhase}
            </AppText>
            {!!p.notes && <AppText>{p.notes}</AppText>}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <AppButton secondary label="Editar perfil" onPress={() => openEdit(p)} />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton destructive label="Eliminar" onPress={() => confirmDelete(p)} />
              </View>
            </View>
          </AppCard>
        ))
      )}

      {editingId ? (
        <AppCard>
          <AppText title>{editingId === 'new' ? 'Nuevo perfil de rompiente' : 'Editar perfil'}</AppText>
          <AppInput
            editable={!saving}
            label="Título del perfil *"
            placeholder="Ej. Mar del NW con marea baja"
            value={draft.title}
            onChangeText={(v) => field('title', v)}
            maxLength={120}
          />
          <Choice
            label="Calidad esperada *"
            value={draft.expectedQuality}
            options={qualities}
            onChange={(v) => field('expectedQuality', v)}
          />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <AppInput
                editable={!saving}
                label="Dirección desde (°)"
                value={draft.directionFrom}
                onChangeText={(v) => field('directionFrom', v)}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppInput
                editable={!saving}
                label="Dirección hasta (°)"
                value={draft.directionTo}
                onChangeText={(v) => field('directionTo', v)}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <AppInput
                editable={!saving}
                label="Altura mín. (m)"
                value={draft.minHeightM}
                onChangeText={(v) => field('minHeightM', v)}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppInput
                editable={!saving}
                label="Altura máx. (m)"
                value={draft.maxHeightM}
                onChangeText={(v) => field('maxHeightM', v)}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
          <AppInput
            editable={!saving}
            label="Viento máximo admisible (km/h)"
            value={draft.maxWindKmh}
            onChangeText={(v) => field('maxWindKmh', v)}
            keyboardType="numbers-and-punctuation"
          />
          <Choice
            label="Fase de marea preferida"
            value={draft.tidePhase}
            options={tides}
            onChange={(v) => field('tidePhase', v)}
          />
          <AppInput
            editable={!saving}
            label="Notas del perfil"
            value={draft.notes}
            onChangeText={(v) => field('notes', v)}
            multiline
            maxLength={4000}
          />
          {!!formError && <ErrorState message={formError} />}
          <AppButton label="Guardar perfil" loading={saving} onPress={() => void submitForm()} />
          <AppButton secondary label="Cancelar" disabled={saving} onPress={cancelForm} />
        </AppCard>
      ) : (
        <AppButton secondary label="+ Añadir perfil de rompiente" onPress={openNew} />
      )}
    </View>
  );
}

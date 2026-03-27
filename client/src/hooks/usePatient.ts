import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

/** Normalize API response: accepts both snake_case (server) and camelCase (cached) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizePatient(p: any) {
  return {
    id: p.id,
    patientCode: p.patient_code ?? p.patientCode ?? '',
    fullName: p.full_name ?? p.fullName ?? '',
    currentStation: p.current_station ?? p.currentStation ?? '',
    groupClassification: p.group_classification ?? p.groupClassification ?? null,
    phone: p.phone ?? undefined,
    dob: p.dob ?? undefined,
    gender: p.gender ?? undefined,
    address: p.address ?? undefined,
    qrCode: p.qr_code ?? p.qrCode ?? undefined,
    syncStatus: p.sync_status ?? p.syncStatus ?? 'pending',
    eventId: p.event_id ?? p.eventId ?? '',
    createdAt: p.created_at ?? p.createdAt ?? '',
    updatedAt: p.updated_at ?? p.updatedAt ?? '',
  }
}

export function usePatient(patientId: string | undefined) {
  return useQuery({
    queryKey: ['patient', patientId],
    queryFn: () => api.get(`/api/patients/${patientId}`).then(r => r.data),
    enabled: !!patientId,
    select: normalizePatient,
  })
}

export function usePatientByQR(qrCode: string | null) {
  return useQuery({
    queryKey: ['patient', 'qr', qrCode],
    queryFn: () => {
      // QR format: eyecamp://{event_id}/{patient_id}  or raw URL-encoded
      const encoded = encodeURIComponent(qrCode!)
      return api.get(`/api/patients/qr/${encoded}`).then(r => r.data)
    },
    enabled: !!qrCode,
    select: normalizePatient,
    retry: 1,
  })
}

export function useEventPatients(eventId: string, station?: string) {
  return useQuery({
    queryKey: ['patients', eventId, station],
    queryFn: () =>
      api
        .get(`/api/events/${eventId}/patients`, { params: { station, limit: 200 } })
        .then(r => (Array.isArray(r.data) ? r.data : r.data?.items ?? [])),
    enabled: !!eventId,
    refetchInterval: 10000,
    select: (data: unknown[]) => data.map(normalizePatient),
  })
}

export function useUpdatePatientStation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ patientId, station }: { patientId: string; station: string }) =>
      api.put(`/api/patients/${patientId}/station`, { station }).then(r => r.data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['patients'] })
      qc.invalidateQueries({ queryKey: ['patient', vars.patientId] })
    },
  })
}

export function useCreatePatient(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.post(`/api/events/${eventId}/patients`, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['patients', eventId] }),
  })
}

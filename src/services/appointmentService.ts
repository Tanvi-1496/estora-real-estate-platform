import { api } from './api'
import type { Appointment } from '../types'

interface CreateAppointmentPayload {
  propertyId: string
  guestName: string
  guestEmail: string
  guestPhone: string
  appointmentDate: string
  appointmentTime: string
  notes?: string
}

export const appointmentService = {
  async createGuest(payload: CreateAppointmentPayload) {
    const { data } = await api.post<{
      success: boolean
      message: string
      emailSent: boolean
      appointment: Appointment
    }>('/appointments/guest', payload)
    return data
  },

  async createAuthenticated(payload: CreateAppointmentPayload) {
    const { data } = await api.post<{
      success: boolean
      message: string
      emailSent: boolean
      appointment: Appointment
    }>('/appointments', payload)
    return data
  },

  async getMine() {
    const { data } = await api.get<{ success: boolean; appointments: Appointment[] }>('/appointments/my')
    return data.appointments
  },

  async cancel(id: string) {
    const { data } = await api.patch<{
      success: boolean
      message: string
      appointment: Appointment
    }>(`/appointments/${id}/cancel`)
    return data
  },
}

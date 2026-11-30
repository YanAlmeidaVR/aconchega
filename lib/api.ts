export const API_URL = '/aconchega'

// Tipos que o BACKEND realmente retorna (baseado no JSON real)
interface HospedeBackend {
  id: number
  cpf: string
  nome: string
  telefone: string
}

interface QuartoBackend {
  id: number
  numero: number
  tipo: string
  status: string
}

interface ReservaBackend {
  id: number
  nomeHospede: string
  cpfHospede: string
  telefoneHospede: string
  numeroQuarto: number
  tipoQuarto: string
  dataCheckIn: string
  dataCheckOut: string
  quantidadePessoas: number
  valorTotal: number
  valorSugerido: number | null
  quantidadeVales: number | null
  statusReserva: string
  statusPagamento: string
  statusChave: string
  metodoPagamento?: string
}

// Tipos do Frontend
export interface Hospede {
  id: number
  cpf: string
  nomeHospede: string
  telefone: string
}

export interface Quarto {
  id: number
  numeroQuarto: number
  tipoQuarto: 'SOLTEIRO' | 'CASAL' | 'TRIPLA'
  quartoStatus: 'DISPONIVEL' | 'OCUPADO' | 'MANUTENÇÃO'
}

export interface Reserva {
  id: number
  nomeHospede: string
  numeroQuarto: number
  dataCheckIn: string
  dataCheckOut: string
  quantidadePessoas: number
  valorTotal: number
  valorSugerido: number | null
  quantidadeVales: number | null
  statusReserva: 'ATIVA' | 'CANCELADA' | 'FINALIZADA'
  statusPagamento: 'PENDENTE' | 'PAGO'
  statusChave: 'NAO_DEVOLVIDA' | 'DEVOLVIDA'
}

// Converter Hospede do backend para frontend
const convertHospede = (hospede: HospedeBackend): Hospede => ({
  id: hospede.id,
  cpf: hospede.cpf,
  nomeHospede: hospede.nome,
  telefone: hospede.telefone,
})

// Converter Quarto do backend para frontend
const convertQuarto = (quarto: QuartoBackend): Quarto => ({
  id: quarto.id,
  numeroQuarto: quarto.numero,
  tipoQuarto: quarto.tipo as Quarto['tipoQuarto'],
  quartoStatus: quarto.status as Quarto['quartoStatus'],
})

// Converter Reserva do backend para frontend (já vem no formato correto!)
const convertReserva = (reserva: ReservaBackend): Reserva => ({
  id: reserva.id,
  nomeHospede: reserva.nomeHospede,
  numeroQuarto: reserva.numeroQuarto,
  dataCheckIn: reserva.dataCheckIn,
  dataCheckOut: reserva.dataCheckOut,
  quantidadePessoas: reserva.quantidadePessoas,
  valorTotal: reserva.valorTotal,
  valorSugerido: reserva.valorSugerido,
  quantidadeVales: reserva.quantidadeVales,
  statusReserva: reserva.statusReserva as 'ATIVA' | 'CANCELADA' | 'FINALIZADA',
  statusPagamento: reserva.statusPagamento as 'PENDENTE' | 'PAGO',
  statusChave: reserva.statusChave as 'NAO_DEVOLVIDA' | 'DEVOLVIDA',
})

export interface ValorSugerido {
  valorSugerido: number
  quantidadeVales: number
}

// Funções da API
export const api = {
  async getValorSugerido(
    dataCheckIn: string,
    dataCheckOut: string,
    quantidadePessoas: number,
    signal?: AbortSignal,
  ): Promise<ValorSugerido> {
    const params = new URLSearchParams({
      checkIn: dataCheckIn,
      checkOut: dataCheckOut,
      quantidadePessoas: String(quantidadePessoas),
    })
    const response = await fetch(`${API_URL}/reservas/valor-sugerido?${params}`, { signal })
    if (!response.ok) throw new Error('Falha ao calcular valor sugerido')
    return response.json()
  },

  async getHospedes(): Promise<Hospede[]> {
    const response = await fetch(`${API_URL}/hospedes`)
    if (!response.ok) throw new Error('Falha ao buscar hóspedes')
    const data: HospedeBackend[] = await response.json()
    return data.map(convertHospede)
  },

  async getQuartos(): Promise<Quarto[]> {
    const response = await fetch(`${API_URL}/quartos`)
    if (!response.ok) throw new Error('Falha ao buscar quartos')
    const data: QuartoBackend[] = await response.json()
    return data.map(convertQuarto)
  },

  async getReservas(): Promise<Reserva[]> {
    const response = await fetch(`${API_URL}/reservas`)
    if (!response.ok) throw new Error('Falha ao buscar reservas')
    const data: ReservaBackend[] = await response.json()
    return data.map(convertReserva)
  },

  async createHospede(hospede: Omit<Hospede, 'id'>): Promise<Hospede> {
    const response = await fetch(`${API_URL}/hospedes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: hospede.nomeHospede,
        cpf: hospede.cpf,
        telefone: hospede.telefone,
      }),
    })
    if (!response.ok) throw new Error('Falha ao criar hóspede')
    const data: HospedeBackend = await response.json()
    return convertHospede(data)
  },

  async updateHospede(id: number, hospede: Partial<Hospede>): Promise<Hospede> {
    const response = await fetch(`${API_URL}/hospedes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: hospede.nomeHospede,
        cpf: hospede.cpf,
        telefone: hospede.telefone,
      }),
    })
    if (!response.ok) throw new Error('Falha ao atualizar hóspede')
    const data: HospedeBackend = await response.json()
    return convertHospede(data)
  },

  async deleteHospede(id: number): Promise<void> {
    const response = await fetch(`${API_URL}/hospedes/${id}`, {
      method: 'DELETE',
    })
    if (!response.ok) throw new Error('Falha ao deletar hóspede')
  },

  async createQuarto(quarto: Omit<Quarto, 'id'>): Promise<Quarto> {
    const response = await fetch(`${API_URL}/quartos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numero: quarto.numeroQuarto,
        tipo: quarto.tipoQuarto,
      }),
    })
    if (!response.ok) throw new Error('Falha ao criar quarto')
    const data: QuartoBackend = await response.json()
    return convertQuarto(data)
  },

  async updateQuartoStatus(numero: number, status: Quarto['quartoStatus']): Promise<Quarto> {
    const response = await fetch(`${API_URL}/quartos/${numero}/status?status=${encodeURIComponent(status)}`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao atualizar status do quarto')
    const data: QuartoBackend = await response.json()
    return convertQuarto(data)
  },

  async checkIn(reservaId: number): Promise<Reserva> {
    const response = await fetch(`${API_URL}/reservas/${reservaId}/check-in`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao fazer check-in')
    const data: ReservaBackend = await response.json()
    return convertReserva(data)
  },

  async checkOut(reservaId: number): Promise<Reserva> {
    const response = await fetch(`${API_URL}/reservas/${reservaId}/check-out`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao fazer check-out')
    const data: ReservaBackend = await response.json()
    return convertReserva(data)
  },

  async devolverChave(reservaId: number): Promise<Reserva> {
    const response = await fetch(`${API_URL}/reservas/${reservaId}/devolucao-chave`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao devolver chave')
    const data: ReservaBackend = await response.json()
    return convertReserva(data)
  },

  async processarPagamento(reservaId: number, metodoPagamento: string = 'DINHEIRO'): Promise<Reserva> {
    const response = await fetch(`${API_URL}/reservas/${reservaId}/pagamento?metodoPagamento=${metodoPagamento}`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao processar pagamento')
    const data: ReservaBackend = await response.json()
    return convertReserva(data)
  },

  async cancelarReserva(reservaId: number): Promise<Reserva> {
    const response = await fetch(`${API_URL}/reservas/${reservaId}/cancelar`, {
      method: 'PUT',
    })
    if (!response.ok) throw new Error('Falha ao cancelar reserva')
    const data: ReservaBackend = await response.json()
    return convertReserva(data)
  },

  async createReserva(reserva: {
  hospedeId: number
  numeroQuarto: number
  dataCheckIn: string
  dataCheckOut: string
  quantidadePessoas: number
  valorTotal?: number
  metodoPagamento?: string
}): Promise<Reserva> {
  const response = await fetch(`${API_URL}/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      hospedeId: reserva.hospedeId,
      numeroQuarto: reserva.numeroQuarto,
      dataCheckIn: reserva.dataCheckIn,
      dataCheckOut: reserva.dataCheckOut,
      quantidadePessoas: reserva.quantidadePessoas,
      valorTotal: reserva.valorTotal,
      metodoPagamento: reserva.metodoPagamento || 'DINHEIRO',
    }),
  })
  
  if (!response.ok) {
    let errorMessage = 'Falha ao criar reserva'
    
    try {
      const errorData = await response.text()
      if (errorData) {
        errorMessage = errorData
      }
    } catch (e) {
      // Ignora erro ao parsear
    }
    
    throw new Error(errorMessage)
  }
  
  const data: ReservaBackend = await response.json()
  return convertReserva(data)
  },
}
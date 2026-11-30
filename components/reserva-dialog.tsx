"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api, type Hospede, type Quarto, type ValorSugerido } from "@/lib/api"
import { handleApiError, showSuccess, type ErrorDialogState } from "@/lib/error-handler"
import { ErrorDialog } from "@/components/error-dialog"
import { DateInput } from "@/components/date-input"

interface ReservaDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  hospedes: Hospede[]
  quartos: Quarto[]
}

export function ReservaDialog({ open, onOpenChange, onSuccess, hospedes, quartos }: ReservaDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    hospedeId: "",
    numeroQuarto: "",
    dataCheckIn: "",
    dataCheckOut: "",
    metodoPagamento: "DINHEIRO" as string,
    quantidadePessoas: "",
  })
  const [sugerido, setSugerido] = useState<ValorSugerido | null>(null)
  const [calculando, setCalculando] = useState(false)
  const [valorTotal, setValorTotal] = useState("")

  // 🎯 Estado do ErrorDialog
  const [errorDialog, setErrorDialog] = useState<ErrorDialogState>({
    open: false,
    title: "",
    description: "",
  })

  // Mostrar TODOS os quartos - a validação de disponibilidade é no backend
  const quartosDisponiveis = quartos

  const pessoas = parseInt(formData.quantidadePessoas)
  const podeCalcular =
    !!formData.dataCheckIn &&
    !!formData.dataCheckOut &&
    formData.dataCheckOut > formData.dataCheckIn &&
    Number.isInteger(pessoas) &&
    pessoas >= 1

  useEffect(() => {
    if (!podeCalcular) {
      setSugerido(null)
      setValorTotal("")
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setCalculando(true)
      try {
        const resultado = await api.getValorSugerido(
          formData.dataCheckIn,
          formData.dataCheckOut,
          pessoas,
          controller.signal,
        )
        setSugerido(resultado)
        setValorTotal(resultado.valorSugerido.toFixed(2))
      } catch (error) {
        if (!controller.signal.aborted) {
          setSugerido(null)
          setValorTotal("")
        }
      } finally {
        if (!controller.signal.aborted) setCalculando(false)
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [podeCalcular, formData.dataCheckIn, formData.dataCheckOut, pessoas])

  useEffect(() => {
    if (!open) {
      setFormData({
        hospedeId: "",
        numeroQuarto: "",
        dataCheckIn: "",
        dataCheckOut: "",
        metodoPagamento: "DINHEIRO",
        quantidadePessoas: "",
      })
      setSugerido(null)
      setValorTotal("")
    }
  }, [open])

  const formatBRL = (valor: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor)

  const valorInformado = valorTotal === "" ? null : parseFloat(valorTotal)
  const valorAlterado =
    sugerido !== null &&
    valorInformado !== null &&
    !Number.isNaN(valorInformado) &&
    Math.abs(valorInformado - sugerido.valorSugerido) >= 0.005

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      await api.createReserva({
        hospedeId: parseInt(formData.hospedeId),
        numeroQuarto: parseInt(formData.numeroQuarto),
        dataCheckIn: formData.dataCheckIn,
        dataCheckOut: formData.dataCheckOut,
        quantidadePessoas: pessoas,
        valorTotal: valorAlterado && valorInformado !== null ? valorInformado : undefined,
        metodoPagamento: formData.metodoPagamento,
      })
      
      showSuccess("Reserva criada com sucesso!")
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      // 🎯 Usar o handleApiError com o ErrorDialog
      handleApiError(error, setErrorDialog)
    } finally {
      setLoading(false)
    }
  }

  // Data mínima é hoje
  const hoje = new Date().toISOString().split("T")[0]

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Nova Reserva</DialogTitle>
              <DialogDescription>Preencha os dados para criar uma nova reserva.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="hospede">Hóspede</Label>
                <Select
                  value={formData.hospedeId}
                  onValueChange={(value) => setFormData({ ...formData, hospedeId: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um hóspede" />
                  </SelectTrigger>
                  <SelectContent>
                    {hospedes.map((hospede) => (
                      <SelectItem key={hospede.id} value={hospede.id.toString()}>
                        {hospede.nomeHospede} - {hospede.cpf}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="quarto">Quarto</Label>
                <Select
                  value={formData.numeroQuarto}
                  onValueChange={(value) => setFormData({ ...formData, numeroQuarto: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um quarto" />
                  </SelectTrigger>
                  <SelectContent>
                    {quartosDisponiveis.length === 0 ? (
                      <SelectItem value="none" disabled>
                        Nenhum quarto cadastrado
                      </SelectItem>
                    ) : (
                      quartosDisponiveis.map((quarto) => (
                        <SelectItem key={quarto.id} value={quarto.numeroQuarto.toString()}>
                          Quarto {quarto.numeroQuarto} - {quarto.tipoQuarto}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="checkIn">Data Check-in</Label>
                  <DateInput
                    id="checkIn"
                    value={formData.dataCheckIn}
                    onChange={(value) => setFormData({ ...formData, dataCheckIn: value })}
                    min={hoje}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="checkOut">Data Check-out</Label>
                  <DateInput
                    id="checkOut"
                    value={formData.dataCheckOut}
                    onChange={(value) => setFormData({ ...formData, dataCheckOut: value })}
                    min={formData.dataCheckIn || hoje}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="quantidadePessoas">Quantidade de pessoas</Label>
                <Input
                  id="quantidadePessoas"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={formData.quantidadePessoas}
                  onChange={(e) => setFormData({ ...formData, quantidadePessoas: e.target.value })}
                  placeholder="2"
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="metodoPagamento">Método de Pagamento</Label>
                <Select
                  value={formData.metodoPagamento}
                  onValueChange={(value) => setFormData({ ...formData, metodoPagamento: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o método" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                    <SelectItem value="PIX">PIX</SelectItem>
                    <SelectItem value="CARTAO_CREDITO">Cartão de Crédito</SelectItem>
                    <SelectItem value="CARTAO_DEBITO">Cartão de Débito</SelectItem>
                    <SelectItem value="TRANSFERENCIA_BANCARIA">Transferência Bancária</SelectItem>
                    <SelectItem value="BOLETO">Boleto</SelectItem>
                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {podeCalcular && (
                <div className="grid gap-3 rounded-lg border bg-muted p-4">
                  {sugerido ? (
                    <>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Valor sugerido</span>
                        <span className="font-medium">{formatBRL(sugerido.valorSugerido)}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Vales de café da manhã</span>
                        <span className="font-medium">{sugerido.quantidadeVales}</span>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="valorTotal">Valor total (R$)</Label>
                        <div className="flex items-center gap-3">
                          <Input
                            id="valorTotal"
                            type="number"
                            min={0}
                            step="0.01"
                            value={valorTotal}
                            onChange={(e) => setValorTotal(e.target.value)}
                            required
                            className="max-w-[160px]"
                          />
                          {valorAlterado && (
                            <span className="text-xs text-muted-foreground">
                              original <span className="line-through">{formatBRL(sugerido.valorSugerido)}</span>
                              {valorInformado !== null && valorInformado < sugerido.valorSugerido && (
                                <> · desconto de {formatBRL(sugerido.valorSugerido - valorInformado)}</>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {calculando ? "Calculando valor sugerido..." : "Não foi possível calcular o valor sugerido."}
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading || quartosDisponiveis.length === 0}>
                {loading ? "Criando..." : "Criar Reserva"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 🎯 ErrorDialog - Modal de erro customizado */}
      <ErrorDialog
        open={errorDialog.open}
        onOpenChange={(open) => setErrorDialog({ ...errorDialog, open })}
        title={errorDialog.title}
        description={errorDialog.description}
      />
    </>
  )
}
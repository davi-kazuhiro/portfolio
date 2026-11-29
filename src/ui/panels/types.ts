// Contrato de todo painel em src/ui/panels/<Id>Panel.tsx.
export interface PanelProps {
  /** id que o painel deve pôr no seu título visível (aria-labelledby do diálogo). */
  titleId: string
  /** Fecha o painel: store + EventBus('panel-closed') + devolução de foco. */
  onClose: () => void
}

/** Estado comum à ilustração (`*Scene`) e ao modo texto (`*Text`) de um painel-cena. */
export interface CloseupModel<A> extends PanelProps {
  /** null = sem atlas (modo texto sem sprites). */
  atlas: A | null
  night: boolean
  /** Entardecer: fundo em `dusk` (dia × tint-dusk). */
  dusk: boolean
}

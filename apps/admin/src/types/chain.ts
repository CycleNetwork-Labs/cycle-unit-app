export interface ChainOption {
  id: string;
  label: string;
  tokenSymbol: string;
  icon: string;
}

export interface ChainSelectProps {
  chains: ChainOption[];
  name: string;
  defaultValue?: string;
  placeholder?: string;
  triggerClassName?: string;
  className?: string;
}

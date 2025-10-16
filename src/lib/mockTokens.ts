import ethIcon from '../img/tokens/eth.svg'
import usdcIcon from '../img/tokens/usdc.svg'
import usdtIcon from '../img/tokens/usdt.svg'
import arbitrumIcon from '../img/chains/arbitrum.svg'
import baseIcon from '../img/chains/base.svg'
import ethereumIcon from '../img/chains/ethereum.svg'
import optimismIcon from '../img/chains/optimism.svg'
import polygonIcon from '../img/chains/polygon.svg'
import type { TokenWithChains } from '../types/token'

export const mockTokenList: TokenWithChains[] = [
  {
    value: 'eth',
    label: 'ETH',
    icon: ethIcon,
    chains: [
      { id: 'ethereum', name: 'Ethereum', slug: 'eth', icon: ethereumIcon },
      { id: 'base', name: 'Base', slug: 'base', icon: baseIcon },
      { id: 'arbitrum', name: 'Arbitrum One', slug: 'arb', icon: arbitrumIcon },
    ],
    usdPrice: 3250,
    balance: '1.25',
  },
  {
    value: 'usdc',
    label: 'USDC',
    icon: usdcIcon,
    chains: [
      { id: 'ethereum', name: 'Ethereum', slug: 'eth', icon: ethereumIcon },
      { id: 'base', name: 'Base', slug: 'base', icon: baseIcon },
      { id: 'optimism', name: 'Optimism', slug: 'op', icon: optimismIcon },
    ],
    usdPrice: 1,
    balance: '5430.00',
  },
  {
    value: 'usdt',
    label: 'USDT',
    icon: usdtIcon,
    chains: [
      { id: 'ethereum', name: 'Ethereum', slug: 'eth', icon: ethereumIcon },
      { id: 'polygon', name: 'Polygon', slug: 'polygon', icon: polygonIcon },
    ],
    usdPrice: 1,
    balance: '812.50',
  },
]

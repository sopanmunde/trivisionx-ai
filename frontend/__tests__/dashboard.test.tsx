import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { Inbox } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import DocumentLibrary from '../components/DocumentLibrary'
import { DashboardStatCard, DashboardSectionCard } from '../components/ui/dashboard-blocks'
import React from 'react'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => ({
    get: vi.fn(),
  }),
  usePathname: () => '/dashboard',
}))

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'dark',
    setTheme: vi.fn(),
    systemTheme: 'dark',
  }),
}))

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => {
      const { initial, animate, exit, transition, whileHover, layoutId, ...cleanProps } = props
      return <div {...cleanProps}>{children}</div>
    },
    button: ({ children, ...props }: any) => {
      const { initial, animate, exit, transition, whileHover, layoutId, ...cleanProps } = props
      return <button {...cleanProps}>{children}</button>
    },
    span: ({ children, ...props }: any) => {
      const { initial, animate, exit, transition, whileHover, layoutId, ...cleanProps } = props
      return <span {...cleanProps}>{children}</span>
    },
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}))

vi.mock('../components/TriVisionXLogo', () => ({
  TriVisionXLogo: () => <div data-testid="sidebar-logo">Logo</div>,
}))

describe('Dashboard Components', () => {
  describe('Sidebar', () => {
    it('should render the Sidebar component inside an AdminCN Card', () => {
      const { container } = render(
        <Sidebar
          conversations={[]}
          folders={[]}
          templates={[]}
          selectedId={null}
          onSelect={vi.fn()}
          onDeleteConversation={vi.fn()}
          onRenameConversation={vi.fn()}
          createFolder={vi.fn()}
        />
      )

      expect(container.querySelector('[data-slot="sidebar"] [data-slot="card"]')).toBeInTheDocument()
      expect(screen.getAllByTestId('sidebar-logo')[0]).toBeInTheDocument()
      expect(screen.getAllByText(/new chat/i)[0]).toBeInTheDocument()
      expect(screen.getAllByText(/folders/i)[0]).toBeInTheDocument()
      expect(screen.getAllByText(/templates/i)[0]).toBeInTheDocument()
      expect(screen.getByText(/recent/i)).toBeInTheDocument()
    })

    it('supports collapsed rail actions and workspace tool expansion', () => {
      const onSelect = vi.fn()
      const setSidebarCollapsed = vi.fn()
      const { container, rerender } = render(
        <Sidebar
          conversations={[]}
          folders={[]}
          templates={[]}
          selectedId="brain"
          onSelect={onSelect}
          onDeleteConversation={vi.fn()}
          onRenameConversation={vi.fn()}
          createFolder={vi.fn()}
          sidebarCollapsed={false}
          setSidebarCollapsed={setSidebarCollapsed}
        />
      )

      fireEvent.click(screen.getByRole('button', { name: /collapse sidebar/i }))
      expect(setSidebarCollapsed).toHaveBeenCalledWith(true)

      rerender(
        <Sidebar
          conversations={[]}
          folders={[]}
          templates={[]}
          selectedId="brain"
          onSelect={onSelect}
          onDeleteConversation={vi.fn()}
          onRenameConversation={vi.fn()}
          createFolder={vi.fn()}
          sidebarCollapsed={true}
          setSidebarCollapsed={setSidebarCollapsed}
        />
      )

      fireEvent.click(screen.getByRole('button', { name: /open sidebar/i }))
      expect(setSidebarCollapsed).toHaveBeenCalledWith(false)

      fireEvent.click(screen.getByRole('button', { name: /brain intelligence/i }))
      expect(onSelect).toHaveBeenCalledWith('brain')
      expect(container.querySelector('[data-slot="sidebar"] [data-slot="card"]')).toBeInTheDocument()
    })
  })

  describe('Header', () => {
    it('should render the Header component', () => {
      render(
        <Header
          sidebarCollapsed={false}
          setSidebarOpen={vi.fn()}
          selectedBot="Fast"
          setSelectedBot={vi.fn()}
        />
      )

      expect(screen.getByLabelText('Open sidebar')).toBeInTheDocument()
    })
  })


  describe('DocumentLibrary', () => {
    it('should render the library container with upload button', async () => {
      vi.stubGlobal('fetch', vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([]),
        })
      ))

      render(
        <DocumentLibrary
          open={true}
          onClose={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByText(/document library/i)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /upload/i })).toBeInTheDocument()
      })

      vi.unstubAllGlobals()
    })
  })

  describe('AdminCN DashboardStatCard & DashboardSectionCard', () => {
    it('renders 3-row KPI card anatomy with circular medallion, trend indicator, data insights, and keyboard accessibility', () => {
      const onActivate = vi.fn()
      render(
        <div className="grid grid-cols-2 gap-4">
          <DashboardStatCard
            title="Monthly inquiry"
            value="589"
            delta="0.4"
            trend="down"
            tone="rose"
            subtitle="less than past month"
            icon={<Inbox className="size-4" data-testid="kpi-icon" />}
            insight={{ type: "sparkline", values: [12, 18, 15, 22, 19], caption: "5d curve" }}
            onClick={onActivate}
          />
          <DashboardStatCard
            title="Sprint Velocity"
            value="84%"
            tone="emerald"
            trend="up"
            delta="8%"
            subtitle="this week"
            icon={<Inbox className="size-4" />}
            insight={{ type: "progress", percent: 84, targetLabel: "Sprint completion" }}
          />
          <DashboardStatCard
            title="Execution Buckets"
            value="42"
            tone="sky"
            icon={<Inbox className="size-4" />}
            insight={{ type: "bars", values: [3, 7, 5, 11, 8, 4, 4], caption: "7d load" }}
          />
          <DashboardStatCard
            title="Memory Split"
            value="16"
            tone="amber"
            icon={<Inbox className="size-4" />}
            insight={{
              type: "segments",
              segments: [
                { label: "Facts", value: 6, tone: "emerald" },
                { label: "Docs", value: 10, tone: "sky" },
              ],
            }}
          />
          <DashboardSectionCard title="Telemetry Overview" description="Active cluster metrics">
            <span>Healthy</span>
          </DashboardSectionCard>
        </div>
      )

      expect(screen.getByText('Monthly inquiry')).toBeInTheDocument()
      expect(screen.getByText('589')).toBeInTheDocument()
      expect(screen.getByText('0.4')).toBeInTheDocument()
      expect(screen.getByText('less than past month')).toBeInTheDocument()
      expect(screen.getByTestId('kpi-icon').parentElement?.className).toContain('rounded-full')
      expect(screen.getByTestId('stat-insight-sparkline')).toBeInTheDocument()
      expect(screen.getByTestId('stat-insight-progress')).toBeInTheDocument()
      expect(screen.getByTestId('stat-insight-bars')).toBeInTheDocument()
      expect(screen.getByTestId('stat-insight-segments')).toBeInTheDocument()
      expect(screen.getByRole('progressbar', { name: 'Sprint completion' })).toHaveAttribute('aria-valuenow', '84')

      const cardBtn = screen.getByRole('button')
      fireEvent.keyDown(cardBtn, { key: 'Enter' })
      fireEvent.keyDown(cardBtn, { key: ' ' })
      expect(onActivate).toHaveBeenCalledTimes(2)

      expect(screen.getByText('Telemetry Overview')).toBeInTheDocument()
      expect(screen.getByText('Healthy')).toBeInTheDocument()
    })
  })
})

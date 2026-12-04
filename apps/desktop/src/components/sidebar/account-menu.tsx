import { Menu } from "@base-ui/react/menu"
import type { SyncStatus } from "@focuslist/core/sync"
import { useUiStore } from "@focuslist/core/ui-store"
import { useAccountStore } from "../../store/account"
import { useSignOut } from "@focuslist/core/sign-out"
import { ITEM_CLASS, POPUP_CLASS } from "../../ui/context-menu"
import SfIcon from "../../ui/sf-icon"
import ToolbarIconButton from "../../ui/toolbar-icon-button"

const STATUS_LABELS: Record<SyncStatus, string> = {
  connecting: "Connecting…",
  synced: "Up to date",
  offline: "Offline. Changes will sync when you're back online.",
}

/*
 * The cloud at the foot of the sidebar: whether this Mac is in step with
 * the sync server, at a glance (crossed out while it isn't), and a menu
 * with the account and Sign Out. Signing out waits for a connection, since
 * it drops this Mac's copy, and changes not yet synced would go with it.
 */
export default function AccountMenu() {
  const email = useAccountStore((state) => state.account?.email)
  const syncStatus = useUiStore((state) => state.syncStatus)
  const signOut = useSignOut()
  const isSynced = syncStatus === "synced"

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <ToolbarIconButton
            aria-label="Account and sync"
            className="ml-auto px-1"
          />
        }
      >
        <SfIcon
          className="size-5"
          name={syncStatus === "offline" ? "icloud.slash" : "icloud"}
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          className="z-50 outline-none"
          side="top"
          sideOffset={6}
        >
          <Menu.Popup className={`${POPUP_CLASS} max-w-64`}>
            <div className="px-3.5 py-1.5 text-sm">
              <div className="truncate font-medium text-neutral-800">
                {email}
              </div>
              <div className="text-neutral-500">
                {STATUS_LABELS[syncStatus]}
              </div>
            </div>
            <Menu.Separator className="mx-3 my-1 h-px bg-neutral-200" />
            <Menu.Item
              className={`${ITEM_CLASS} text-neutral-700 data-[disabled]:text-neutral-300 data-[highlighted]:bg-neutral-100`}
              disabled={!isSynced}
              onClick={() => void signOut()}
            >
              Sign Out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

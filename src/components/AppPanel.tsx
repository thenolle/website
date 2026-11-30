/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import type { Messages } from '../i18n/types.ts'

export function AppPanel(props: { text: Messages }): Child {
  const { app } = props.text
  const status = app.status
  return (
    <div class="panel app" data-app>
      <h3 class="panel__title">{app.title}</h3>
      <p class="muted">{app.intro}</p>
      <div class="app__actions">
        <div class="app__push" data-push data-state="off">
          <button type="button" class="btn" data-push-toggle data-enable={app.enable} data-disable={app.disable} hidden>
            {app.enable}
          </button>
          <p
            class="app__status"
            role="status"
            data-push-status
            data-unsupported={status.unsupported}
            data-install={status.install}
            data-blocked={status.blocked}
            data-off={status.off}
            data-on={status.on}
            data-working={status.working}
            data-error={status.error}
          ></p>
        </div>
        <button type="button" class="btn" data-install hidden>
          {app.install}
        </button>
        <p class="app__status" data-install-done hidden>
          {app.installed}
        </p>
      </div>
    </div>
  )
}
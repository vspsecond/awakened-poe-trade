<template>
  <widget :config="config" :hideable="false" :removable="false" move-handles="corners" v-slot="{ isEditing }">
    <div class="widget-default-style">
      <div class="p-1.5 flex gap-1 items-center">
        <span class="el-lens mx-1.5" title="Exile Lens" />
        <template v-for="widget in widgets" :key="widget.wmId">
          <button @click="toggle(widget)"
            :class="[$style.widgetBtn, { [$style.active]: widget.wmWants === 'show' }]"
            :title="widget.name" :aria-label="widget.name"
          >
            <i v-if="widget.icon" class="fas" :class="widget.icon" />
            <template v-if="widget.title">{{ widget.title }}</template>
          </button>
        </template>
        <ui-popover v-if="instantiableWidgets.length">
          <template #target>
            <button :class="$style.widgetBtn" :title="t(':add')" :aria-label="t(':add')"><i class="fas fa-ellipsis"></i></button>
          </template>
          <template #content>
            <div class="flex flex-col justify-center">
              <div class="el-hint px-2 py-1 select-none whitespace-nowrap">{{ t(':add') }}</div>
              <button v-for="spec in instantiableWidgets" :key="spec.type"
                :class="$style.menuItem"
                @click="createOfType(spec.type)">{{ t(spec.trNameKey ?? spec.type) }}</button>
            </div>
          </template>
        </ui-popover>
      </div>
      <div v-if="isEditing" class="px-2.5 pb-2 whitespace-nowrap">
        <ui-toggle v-model="config.alwaysShow">{{ t(':always_show') }}</ui-toggle>
      </div>
      <div v-else class="px-1.5 pb-1.5">
        <textarea class="el-input resize-none block w-full" :class="$style.paste"
          rows="1" spellcheck="false"
          :placeholder="t(':price_check')" @input="handleItemPaste"></textarea>
      </div>
    </div>
  </widget>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, inject } from 'vue'
import UiToggle from '@/web/ui/UiToggle.vue'
import UiPopover from '@/web/ui/Popover.vue'
import { Widget as IWidget, WidgetManager, WidgetMenu, WidgetSpec } from './interfaces'
import { registry } from './widget-registry'
import { Host } from '@/web/background/IPC'
import Widget from './Widget.vue'
import { useI18nNs } from '@/web/i18n'

export default defineComponent({
  widget: {
    type: 'menu',
    instances: 'single',
    initInstance: (): WidgetMenu => {
      return {
        wmId: 0,
        wmType: 'menu',
        wmTitle: '',
        wmWants: 'show',
        wmZorder: 1,
        wmFlags: ['invisible-on-blur', 'menu::skip'],
        anchor: {
          pos: 'tl',
          x: 5,
          y: 5
        },
        alwaysShow: false
      }
    }
  } satisfies WidgetSpec,
  components: { Widget, UiToggle, UiPopover },
  props: {
    config: {
      type: Object as PropType<WidgetMenu>,
      required: true
    }
  },
  setup (props) {
    const wm = inject<WidgetManager>('wm')!
    const { t } = useI18nNs('widget_menu')

    const widgets = computed(() => {
      return wm.widgets.value.filter(widget =>
        !widget.wmFlags.includes('menu::skip') &&
        (props.config.alwaysShow || (widget.wmWants === 'hide'))
      ).map((widget) => {
        const regexMatch = widget.wmTitle
          .match(/^(?:\{icon=(?<icon>[^}]+)\}\s*)?(?<title>.*)$/)
        const spec = registry.widgets.find(({ widget: { type } }) => type === widget.wmType)?.widget
        return {
          wmId: widget.wmId,
          wmWants: widget.wmWants,
          name: regexMatch?.groups!.title ||
            t((widget.wmType === 'settings') ? 'settings.title' : (spec?.trNameKey ?? widget.wmType)),
          title: regexMatch?.groups!.title ||
            ((!regexMatch?.groups!.icon) ? `#${widget.wmId}` : undefined),
          icon: regexMatch?.groups!.icon
        }
      })
    })

    return {
      t,
      widgets,
      instantiableWidgets: computed(() => {
        return registry.widgets
          .filter(({ widget }) => widget.instances === 'multi')
          .map(({ widget }) => widget)
      }),
      createOfType (type: string) {
        wm.create(type)
      },
      toggle (widget: Pick<IWidget, 'wmId' | 'wmWants'>) {
        if (widget.wmWants === 'hide') {
          wm.show(widget.wmId)
        } else {
          wm.hide(widget.wmId)
        }
      },
      handleItemPaste (e: Event) {
        const target = e.target as HTMLInputElement
        const inputRect = target.getBoundingClientRect()
        Host.selfDispatch({
          name: 'MAIN->CLIENT::item-text',
          payload: {
            clipboard: target.value,
            position: {
              x: window.screenX + inputRect.x + inputRect.width / 2,
              y: window.screenY + inputRect.y + inputRect.height / 2
            },
            focusOverlay: true,
            target: 'price-check'
          }
        })
        target.value = ''
      }
    }
  }
})
</script>

<style lang="postcss" module>
.widgetBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-width: 2rem;
  height: 2rem;
  padding: 0 0.5rem;
  border-radius: var(--el-radius-control);
  border: 1px solid transparent;
  color: var(--el-text-2);
  white-space: nowrap;
  font-size: 0.9375rem;
  transition: background-color var(--el-dur) var(--el-ease), color var(--el-dur) var(--el-ease), border-color var(--el-dur) var(--el-ease);

  &:hover {
    background: var(--el-bg-raised);
    border-color: var(--el-border);
    color: var(--el-text);
  }

  &.active {
    background: var(--el-accent-soft);
    border-color: rgba(226, 184, 102, 0.3);
    color: var(--el-accent);
  }
}

.menuItem {
  text-align: left;
  white-space: nowrap;
  padding: 0.25rem 0.5rem;
  border-radius: var(--el-radius-chip);
  color: var(--el-text);

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
}

.paste {
  min-width: 14rem;
  line-height: 1.25rem;
}
</style>

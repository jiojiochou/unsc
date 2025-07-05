import { defineComponent, h } from 'vue'

export const Hidden = defineComponent({
  props: {
    as: {
      type: String,
      default: 'div',
    },
    visible: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { slots }) {
    return () => {
      return h(props.as, {
        inert: !props.visible,
        style: !props.visible
          ? {
              position: 'fixed',
              top: 1,
              left: 1,
              width: 1,
              height: 0,
              padding: 0,
              margin: -1,
              overflow: 'hidden',
              clip: 'rect(0, 0, 0, 0)',
              whiteSpace: 'nowrap',
              borderWidth: '0',
            }
          : '',
      }, slots)
    }
  },
})

// packageA/pages/direction/components/transit_noRAIL/transit_noRAIL.js
const { prefixUrl } = require('@/config/config')
Component({
	/**
	 * 组件的属性列表
	 */
	properties: {
		data: {
			type: Object,
			value: {},
			observer(v) {
				const temp = v.map((item) => {
					let goTime_RAIL = 0 // 去高铁的时间
					let isRAIL = false // 标记是否到高铁
					let goTime_DEST = 0 // 去目的地的时间
					let GInfo = {} // 高铁的信息
					item.steps.forEach((step) => {
						if (step.mode === 'WALKING') {
							if (!isRAIL) {
								goTime_RAIL += step.duration
							} else {
								goTime_DEST += step.duration
							}
						} else if (step.mode === 'TRANSIT') {
							const info = step.lines[0]
							if (info.vehicle === 'RAIL') {
								isRAIL = true
								GInfo = {
									title: info.title,
									geton: { title: info.geton.title, time: info.departure_time },
									getoff: { title: info.getoff.title, time: info.arrive_time },
								}
							}
						}
					})
					return {
						duration: item.duration,
						totalDistance_WALKING: item.totalDistance_WALKING,
						goTime_RAIL,
						goTime_DEST,
						GInfo,
						mode: isRAIL ? 'RAIL' : 'NO_RAIL',
					}
				})
				this.setData({
					simplifyData: temp,
				})
			},
		},
	},

	/**
	 * 组件的初始数据
	 */
	data: {
		prefixUrl: prefixUrl,
		simplifyData: [],
	},

	/**
	 * 组件的方法列表
	 */
	methods: {
		onSelectRoute(e) {
			const index = e.currentTarget.dataset.index
			this.triggerEvent('selectRoute', {
				index,
			})
		},
	},
})

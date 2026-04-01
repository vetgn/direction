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
					let station_count_all = 0 // 统计总的站点数量
					let start_geton = '' // 记录起点的上车站点信息
					const steps = item.steps.map((item) => {
						if (item.mode === 'WALKING') {
							// 步行
							return {
								mode: item.mode,
							}
						} else {
							// 公共交通
							const info = item.lines[0]
							station_count_all += info.station_count // 统计总的站点数量
							let title = ''

							if (info.vehicle === 'SUBWAY') {
								title = info.title.split('地铁')[1]
								if (start_geton === '') {
									start_geton = `${info.geton.title}(${info.geton.exit.title}) 上车`
								}
							} else if (info.vehicle === 'BUS') {
								title = info.title
								if (start_geton === '') {
									start_geton = `${info.geton.title} 上车`
								}
							}
							return {
								mode: info.vehicle,
								title: title,
							}
						}
					})
					return {
						duration: item.duration,
						price: (item.price / 100).toFixed(0),
						totalDistance_WALKING: item.totalDistance_WALKING,
						station_count_all,
						start_geton,
						steps: steps,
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

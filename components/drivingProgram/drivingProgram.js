// packageA/pages/direction/components/drivingProgram/drivingProgram.js
const { prefixUrl } = require('@/config/config')
Component({
	/**
	 * 组件的属性列表
	 */
	properties: {
		data: {
			type: Array,
			value: [],
			observer(newVal) {
				this.handleData(newVal)
			},
		},
	},

	/**
	 * 组件的初始数据
	 */
	data: {
		prefixUrl,
		routes: [],
		activeIndex: 0,
	},

	/**
	 * 组件的方法列表
	 */
	methods: {
		handleData(v) {
			let arr = v.map((item, index) => {
				let tag = ''
				if (item.tags?.[0]) {
					switch (item.tags[0]) {
						case 'EXPERIENCE':
							tag = '经验路线'
							break
						case 'RECOMMEND':
							tag = '推荐路线'
							break
						case 'LEAST_LIGHT':
							tag = '红绿灯少'
							break
						case 'LEAST_TIME':
							tag = '时间最短'
							break
						case 'LEAST_DISTANCE':
							tag = '距离最短'
							break

						default:
							tag = index === 0 ? '方案一' : index === 1 ? '方案二' : '方案三'
							break
					}
				} else {
					tag = index === 0 ? '方案一' : index === 1 ? '方案二' : '方案三'
				}
				return {
					indexId: index,
					tags: tag,
					duration: item.duration ? item.duration + '分钟' : '无',
					distance: item.distance ? (item.distance / 1000).toFixed(1) + '公里' : '无',
					traffic_light_count: item.traffic_light_count,
				}
			})

			// const minFare = Math.min(...v.map((item) => item.taxi_fare?.fare))
			// arr.push({
			// 	indexId: v.length,
			// 	tags: '打车',
			// 	fare: minFare + '元起',
			// })
			this.setData({
				routes: arr,
				activeIndex: 0,
			})
		},
		changeRoute(e) {
			const { routes, activeIndex } = this.data
			const { indexId } = e.currentTarget.dataset
			// if (indexId === routes.length - 1 || activeIndex === indexId) return
			this.triggerEvent('changeRoute', { indexId })
			this.setData({
				activeIndex: indexId,
			})
		},
	},
})

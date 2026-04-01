// packageA/pages/direction/components/stepsDetail/stepsDetail.js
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
				this.handleData(v)
			},
		},
		startPoint: {
			type: Object,
			value: {},
		},
		endPoint: {
			type: Object,
			value: {},
		},
	},

	/**
	 * 组件的初始数据
	 */
	data: {
		prefixUrl,
		handleData: {},
		fold: {}, // 折叠状态
	},

	/**
	 * 组件的方法列表
	 */
	methods: {
		handleData(v) {
			const steps = v.steps || []
			let fold = {} // 折叠状态
			const handleSteps = steps.map((step, step_index) => {
				if (step.mode === 'WALKING') {
					return {
						id: `${step_index}_${step.mode}`,
						mode: step.mode,
						distance:
							step.distance < 1000
								? `${step.distance}米`
								: `${(step.distance / 1000).toFixed(1)}公里`,
						duration: step.duration,
					}
				} else {
					const line = step.lines[0]
					if (['SUBWAY', 'BUS'].includes(line.vehicle)) {
						const key = `${step_index}_${line.vehicle}_${line.id}`
						fold[key] = false
						const stations = line.stations || []
						const stationList = stations
							.map((station, index) => {
								return {
									id: station.id,
									title: station.title,
								}
							})
							.filter((item, index) => index !== stations.length - 1)
						return {
							id: key,
							mode: line.vehicle,
							// 上车站点
							geton:
								line.vehicle === 'SUBWAY'
									? `${line.geton.title} 地铁站`
									: `${line.geton.title} 公交站`,
							title: line.vehicle === 'SUBWAY' ? `${line.title.split('地铁')[1]}` : `${line.title}`, // 线路名称
							destination: `${line.destination.title}方向`, // 地铁方向
							start_time: `首 ${line.start_time}`, // 首
							end_time: `末 ${line.end_time}`, // 末
							station_count: `乘坐${line.station_count}站`, // 站数
							duration: `${line.duration}分钟`, // 分钟
							stationList, // 站点列表
							// 下车站点
							getoff:
								line.vehicle === 'SUBWAY'
									? `${line.getoff.title} 地铁站`
									: `${line.getoff.title} 公交站`,
						}
					} else {
						const key = `${step_index}_${line.vehicle}_${line.id || line.title}`
						fold[key] = false
						const hour = (line.duration / 60).toFixed(0)
						const minute = line.duration % 60
						const duration = `${hour}小时${minute}分`
						return {
							id: key,
							mode: line.vehicle,
							geton: `${line.geton.title}`, // 上车站点
							title: `${line.title}`, // 线路名称
							departure_time: `${line.departure_time}`, // 出发时间
							arrive_time: `${line.arrive_time}`, // 到达时间
							duration, // 时长
							getoff: `${line.getoff.title}`, // 下车站点
						}
					}
				}
			})
			console.log('🚀 ~ handleSteps:', handleSteps)
			console.log('🚀 ~ fold:', fold)
			this.setData({
				handleData: handleSteps,
				fold: fold,
			})
		},
		toggleFold(e) {
			const id = e.currentTarget.dataset.id
			const fold = this.data.fold
			fold[id] = !fold[id]
			this.setData({
				fold: fold,
			})
		},
	},
})

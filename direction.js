// packageA/pages/direction/direction.js
const app = getApp()
const { prefixUrl } = require('@/config/config')
const { navBack } = require('@/utils/util.js')

Page({
	data: {
		statusBarHeight: app.globalData.menuButton.top,
		prefixUrl: prefixUrl,
		// 地图配置
		centerLongitude: null,
		centerLatitude: null,
		includePadding: [
			280, // 上：导航栏+top区域的高度
			40, // 右：留20px边距
			200, // 下：bottom区域高度+20px边距
			40, // 左：留20px边距
		],
		/* 点 */
		polyline: [],
		startPoint: {},
		endPoint: {},
		/* 标记点 */
		markers: [
			{
				id: 1,
				latitude: null,
				longitude: null,
				iconPath: prefixUrl + 'icon/icon_7ebfde217dfb47ef9120458cfbafaf8a_start.png',
				width: 40,
				height: 40,
			},
			{
				id: 2,
				latitude: null,
				longitude: null,
				iconPath: prefixUrl + 'icon/icon_7d870b3cb7594aeca416ac64a99a04bf_end.png',
				width: 40,
				height: 40,
			},
		],
		/* 出行方式 */
		travelList: [
			{ name: '打车/导航', value: 'taxi', url: '' },
			{ name: '驾车', value: 'driving', url: 'driving' },
			{ name: '公交地铁', value: 'transit', url: 'transit' },
			{ name: '步行', value: 'walking', url: 'walking' },
			{ name: '骑行', value: 'bicycling', url: 'bicycling' },
		],
		selectTravel: 'driving',
		originalRoutes: [],
		// mask
		showMask: false,
		maskTitle: '',
		/* 公交地铁 */
		transitList: [
			{ name: '综合推荐', value: 'RECOMMEND' },
			{ name: '步行少', value: 'LEAST_WALKING' },
			{ name: '换乘少', value: 'LEAST_TRANSFER' },
			{ name: '地铁优先', value: 'RECOMMEND,SUBWAY_FIRST' },
		],
		selectTransitPolicy: 'RECOMMEND',
		departure_time: new Date().getTime(),
		switchTransitMap: false, // 切换公交地铁地图
		vehicleTypeIsRAIL: false, // 是否是高铁
		/* 抽屉 */
		dragLength: 100, // 拖动触发阈值(px)
		drawerHeight: 0, // 当前高度
		screenHeight: 0, // 屏幕高度
		minHeight: 0, // 档位1：最小（仅显示把手+头部）
		midHeight: 0, // 档位2：50%屏幕
		maxHeight: 0, // 档位3：70%屏幕
		startY: 0, // 触摸起始Y
		startHeight: 0, // 触摸起始高度
		selectTransitIndex: -1, // 选中的公交地铁索引
		selectTransitRoute: {}, // 选中的公交地铁路线
		transitMapMove: false, // 公交地铁地图是否移动
	},
	onLoad(options) {
		const { startPoint, endPoint } = options
		if (startPoint) {
			try {
				const startPoint_temp = JSON.parse(decodeURIComponent(startPoint))
				this.setData({
					startPoint: startPoint_temp,
					'markers[0].latitude': startPoint_temp.latitude,
					'markers[0].longitude': startPoint_temp.longitude,
				})
			} catch (err) {}
		}
		if (endPoint) {
			try {
				const endPoint_temp = JSON.parse(decodeURIComponent(endPoint))
				this.setData({
					endPoint: endPoint_temp,
					'markers[1].latitude': endPoint_temp.latitude,
					'markers[1].longitude': endPoint_temp.longitude,
				})
			} catch (err) {}
		}
	},
	onReady() {
		this.mapCtx = wx.createMapContext('myMap')
		const { startPoint, endPoint } = this.data
		this.direction({ startPoint, endPoint })
		console.log('进来')
		this.initDrawerSize()
	},
	navBack,
	flushRoute() {
		this.direction({
			startPoint: this.data.startPoint,
			endPoint: this.data.endPoint,
		})
	},
	returnLocation() {
		const _this = this
		wx.getLocation({
			type: 'wgs84',
			success(res) {
				_this.mapCtx.moveToLocation({
					latitude: res.latitude,
					longitude: res.longitude,
				})
			},
		})
	},
	// 切换出行方式
	changeTravel(e) {
		const { value } = e.detail
		if (value === 'taxi') {
			const { endPoint } = this.data
			wx.openLocation({
				name: endPoint.name,
				latitude: endPoint.latitude,
				longitude: endPoint.longitude,
			})
			return
		}
		this.setData({ selectTravel: value }, () => {
			// 原 observers: selectTravel 监听 → 手动调用路线规划
			const { startPoint, endPoint } = this.data
			this.direction({ startPoint, endPoint })
		})
	},
	direction({ startPoint, endPoint }) {
		const { selectTravel, travelList } = this.data
		const url = travelList.find((item) => item.value === selectTravel)?.url
		this.setData({ showMask: true, maskTitle: '加载中...' }, () => {
			switch (selectTravel) {
				case 'driving':
					this.direction_driving({ url, startPoint, endPoint })
						.then(() => this.setData({ showMask: false }))
						.catch(() => this.setData({ maskTitle: '请求错误' }))
					break
				case 'transit':
					this.direction_transit({ url, startPoint, endPoint })
						.then(() => this.setData({ showMask: false }))
						.catch((err) => this.setData({ maskTitle: err }))
					break
				case 'walking':
				case 'bicycling':
					this.direction_walking_bicycling({ url, startPoint, endPoint })
						.then(() => this.setData({ showMask: false }))
						.catch((err) => this.setData({ maskTitle: err }))
					break
				default:
					break
			}
		})
	},
	// 驾车路线
	direction_driving({ url, startPoint, endPoint }) {
		const _this = this
		const { includePadding } = this.data
		return new Promise((resolve, reject) => {
			wx.request({
				url: `https://apis.map.qq.com/ws/direction/v1/${url}/?key=${app.globalData.tencentMapKey}&from=${startPoint.latitude},${startPoint.longitude}&to=${endPoint.latitude},${endPoint.longitude}&get_mp=1`,
				success(res) {
					try {
						const result = res.data.result
						const routes = result.routes
						let polylineArray = []
						let allPoints = []
						routes.forEach((route, index) => {
							const coors = route.polyline
							const pl = _this.travelUnZip(coors)
							allPoints = allPoints.concat(pl)
							if (index !== 0) {
								polylineArray.push({
									points: pl,
									color: '#afdcc7',
									width: 12,
									arrowLine: true,
									indexId: index,
								})
							}
						})
						const mainRoute = routes[0]
						const pl = _this.travelUnZip(mainRoute.polyline)
						polylineArray.push({
							points: pl,
							color: '#58c16c',
							width: 12,
							arrowLine: true,
							indexId: 0,
						})
						_this.setData(
							{
								centerLatitude: allPoints[0]?.latitude,
								centerLongitude: allPoints[0]?.longitude,
								polyline: polylineArray,
								originalRoutes: routes,
							},
							() => {
								_this.mapCtx.includePoints({ points: allPoints, padding: includePadding })
								resolve()
							},
						)
					} catch (err) {
						reject(err)
					}
				},
				fail(err) {
					reject(err)
				},
			})
		})
	},
	// 步行/骑行
	direction_walking_bicycling({ url, startPoint, endPoint }) {
		const _this = this
		const { includePadding } = this.data
		return new Promise((resolve, reject) => {
			wx.request({
				url: `https://apis.map.qq.com/ws/direction/v1/${url}/?key=${app.globalData.tencentMapKey}&from=${startPoint.latitude},${startPoint.longitude}&to=${endPoint.latitude},${endPoint.longitude}`,
				success(res) {
					if (res.data.status === 0) {
						const result = res.data.result
						const routes = result.routes[0]
						let polylineArray = []
						let allPoints = []
						const pl = _this.travelUnZip(routes.polyline)
						allPoints = allPoints.concat(pl)
						polylineArray.push({
							points: pl,
							color: '#448bff',
							borderWidth: 2,
							borderColor: '#3c5ecf',
							width: 12,
							arrowLine: true,
							indexId: 0,
						})
						const hour = (routes.duration / 60).toFixed(0)
						const minute = (routes.duration % 60).toFixed(0)
						const originalRoutes = {
							...routes,
							distance: (routes.distance / 1000).toFixed(0),
							duration: `${hour}小时${minute}分`,
						}
						_this.setData(
							{
								centerLatitude: allPoints[0]?.latitude,
								centerLongitude: allPoints[0]?.longitude,
								polyline: polylineArray,
								originalRoutes: originalRoutes,
							},
							() => {
								_this.mapCtx.includePoints({ points: allPoints, padding: includePadding })
								resolve()
							},
						)
					} else {
						reject(res.data.message)
					}
				},
				fail(err) {
					reject(err)
				},
			})
		})
	},
	// 公交地铁
	direction_transit({ url, startPoint, endPoint }) {
		const _this = this
		const { selectTransitPolicy, departure_time } = this.data
		const timestamp10 = Math.floor(departure_time / 1000)
		return new Promise((resolve, reject) => {
			wx.request({
				url: `https://apis.map.qq.com/ws/direction/v1/${url}/?key=${app.globalData.tencentMapKey}&from=${startPoint.latitude},${startPoint.longitude}&to=${endPoint.latitude},${endPoint.longitude}&policy=${selectTransitPolicy}&departure_time=${timestamp10}`,
				success(res) {
					if (res.data.status === 0) {
						const result = res.data.result
						const routes = result.routes
						let vehicleTypeIsRAIL = false
						const originalRoutes = routes.map((route) => {
							const hour = (route.duration / 60).toFixed(0)
							const minute = (route.duration % 60).toFixed(0)
							let totalDistance_WALKING = 0
							if (route.steps?.length) {
								totalDistance_WALKING = (
									route.steps.reduce((acc, step) => {
										if (step.mode === 'WALKING') acc += step.distance
										else if (step?.lines[0].vehicle === 'RAIL') vehicleTypeIsRAIL = true
										return acc
									}, 0) / 1000
								).toFixed(1)
							}
							return {
								...route,
								distance: (route.distance / 1000).toFixed(0),
								duration: `${hour}小时${minute}分`,
								totalDistance_WALKING,
							}
						})
						_this.setData({ originalRoutes, vehicleTypeIsRAIL }, resolve)
					} else {
						reject(res.data.message)
					}
				},
				fail(err) {
					reject(err)
				},
			})
		})
	},
	travelUnZip(data) {
		const coors = [...data]
		const kr = 1000000
		let pl = []
		for (let i = 2; i < coors.length; i++) coors[i] = Number(coors[i - 2]) + Number(coors[i]) / kr
		for (let i = 0; i < coors.length; i += 2)
			pl.push({ latitude: coors[i], longitude: coors[i + 1] })
		return pl
	},
	// 切换路线
	onChangeRoute(e) {
		const { indexId } = e.detail
		const { polyline } = this.data
		const data = [...polyline]
		const selectIndex = data.findIndex((item) => item.indexId === indexId)
		const temp = data.splice(selectIndex, 1)[0]
		const arr = [
			...data.map((item) => ({ ...item, color: '#afdcc7' })),
			{ ...temp, color: '#58c16c' },
		]
		this.setData({ polyline: arr })
	},
	// 交换起点终点
	onSwapPoints() {
		const { startPoint, endPoint } = this.data
		this.setData({ startPoint: endPoint, endPoint: startPoint }, () => {
			// 原 observers: startPoint/endPoint 监听 → 手动更新标记点
			this.setData({
				'markers[0].latitude': endPoint.latitude,
				'markers[0].longitude': endPoint.longitude,
				'markers[1].latitude': startPoint.latitude,
				'markers[1].longitude': startPoint.longitude,
			})
			this.direction({ startPoint: endPoint, endPoint: startPoint })
		})
	},
	onChooseLocation(e) {
		const { type } = e.detail
		let address = type === 'startPoint' ? this.data.startPoint.name : this.data.endPoint.name
		address = address == '我的位置' ? '' : address
		wx.navigateTo({
			url: `/packageA/pages/selectAddress/selectAddress?type=${type}&address=${address || ''}`,
		})
	},
	// 切换地址
	changeAddress({ type, address }) {
		this.setData({ [type]: address }, () => {
			// 原 observers: startPoint/endPoint 监听 → 手动更新标记点
			if (type === 'startPoint') {
				this.setData({
					'markers[0].latitude': address.latitude,
					'markers[0].longitude': address.longitude,
				})
			} else {
				this.setData({
					'markers[1].latitude': address.latitude,
					'markers[1].longitude': address.longitude,
				})
			}
			this.direction({ startPoint: this.data.startPoint, endPoint: this.data.endPoint })
		})
	},
	/* 公交地铁 */
	changeTransitPolicy(e) {
		const { value } = e.detail
		this.setData({ selectTransitPolicy: value }, () => {
			this.direction({ startPoint: this.data.startPoint, endPoint: this.data.endPoint })
		})
	},
	changeDepartureTime(e) {
		const { departure_time } = e.detail
		this.setData({ departure_time }, () => {
			this.direction({ startPoint: this.data.startPoint, endPoint: this.data.endPoint })
		})
	},
	backTransit() {
		this.setData({ switchTransitMap: false }, () => {
			// 原 observers: switchTransitMap 监听 → 手动调用
			this.initDrawerSize()
		})
	},
	onSelectRoute(e) {
		const { index } = e.detail
		const { originalRoutes, vehicleTypeIsRAIL } = this.data
		const _this = this
		const selectTransitRoute = originalRoutes[index]
		this.setData({ selectTransitIndex: index, selectTransitRoute, switchTransitMap: true }, () => {
			// 原 observers: switchTransitMap 监听 → 手动调用
			setTimeout(() => this.initDrawerSize(), 0)

			let polylineArray = []
			let allPoints = []
			let easeSteps = []
			let station_count_all = 0
			selectTransitRoute.steps.forEach((step) => {
				if (step.mode === 'WALKING') {
					const pl = _this.travelUnZip(step.polyline)
					allPoints.push(...pl)
					polylineArray.push({
						points: pl,
						color: '#448bff',
						borderWidth: 2,
						borderColor: '#3c5ecf',
						width: 12,
						arrowLine: true,
					})
					easeSteps.push({ mode: 'WALKING' })
				} else {
					const line = step.lines[0]
					station_count_all += line.station_count
					const pl = _this.travelUnZip(line.polyline)
					allPoints.push(...pl)
					let temp_color = '#58c16c'
					if (line.vehicle === 'SUBWAY') {
						easeSteps.push({ title: line.title.split('地铁')[1], mode: 'SUBWAY' })
					} else if (line.vehicle === 'BUS') {
						easeSteps.push({ title: line.title, mode: 'BUS' })
						temp_color = '#81be7f'
					} else if (line.vehicle === 'RAIL') {
						easeSteps.push({ title: line.title, mode: 'RAIL' })
						temp_color = '#2852b7'
					}
					polylineArray.push({ points: pl, color: temp_color, width: 12, arrowLine: true })
				}
			})
			_this.setData(
				{
					polyline: [],
					centerLatitude: allPoints[0]?.latitude,
					centerLongitude: allPoints[0]?.longitude,
					polyline: polylineArray,
					selectTransitRoute: {
						...selectTransitRoute,
						easeSteps,
						station_count_all,
						price: (selectTransitRoute.price / 100).toFixed(0),
					},
				},
				() => {
					setTimeout(() => {
						_this.mapCtx.includePoints({ points: allPoints, padding: [100, 40, 240, 40] })
					}, 300)
				},
			)
		})
	},
	// 抽屉
	initDrawerSize() {
		const systemInfo = wx.getSystemInfoSync()
		const screenHeight = systemInfo.screenHeight
		this.setData({ screenHeight, midHeight: screenHeight * 0.5, maxHeight: screenHeight * 0.7 })
		const query = this.createSelectorQuery()
		query.select('.drawer-handle').boundingClientRect()
		query.select('.drawer-header').boundingClientRect()
		query.exec((res) => {
			const handleHeight = res[0]?.height || 20
			const headerHeight = res[1]?.height || 40
			const minHeight = handleHeight + headerHeight
			this.setData({ minHeight, drawerHeight: minHeight })
		})
	},
	onDrawerTouchStart(e) {
		this.setData({
			startY: e.touches[0].clientY,
			startHeight: this.data.drawerHeight,
			transitMapMove: true,
		})
	},
	onDrawerTouchMove(e) {
		const moveY = e.touches[0].clientY
		const diffY = this.data.startY - moveY
		let newHeight = this.data.startHeight + diffY
		newHeight = Math.max(this.data.minHeight, Math.min(this.data.maxHeight, newHeight))
		this.setData({ drawerHeight: newHeight })
	},
	onDrawerTouchEnd() {
		const { drawerHeight, minHeight, midHeight, maxHeight } = this.data
		let targetHeight = minHeight
		if (drawerHeight < (minHeight + midHeight) / 2) targetHeight = minHeight
		else if (drawerHeight < (midHeight + maxHeight) / 2) targetHeight = midHeight
		else targetHeight = maxHeight
		this.setData({ drawerHeight: targetHeight, transitMapMove: false })
	},
})

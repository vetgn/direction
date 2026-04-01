// packageA/pages/direction/components/directionTop/directionTop.js
Component({
	/**
	 * 组件的属性列表
	 */
	properties: {
		startPoint: {
			type: Object,
			value: {},
		},
		endPoint: {
			type: Object,
			value: {},
		},
		selectTravel: {
			type: String,
			value: 'driving',
		},
		travelList: {
			type: Array,
			value: [],
		},
		transitList: {
			type: Array,
			value: [],
		},
		selectTransitPolicy: {
			type: String,
			value: '',
		},
		departure_time: {
			type: Number,
			value: new Date().getTime(),
		},
		isRAIL: {
			// 是否包含高铁
			type: Boolean,
			value: false,
		},
	},

	/**
	 * 组件的初始数据
	 */
	data: {
		showTimePicker: false,
		minDate: new Date().getTime(),
		timeValue: '',
		timeString: '现在出发',
		timeStringTemp: '',
		formatter(type, value) {
			if (type === 'year') {
				return `${value}年`
			}
			if (type === 'month') {
				return `${value}月`
			}
			if (type === 'day') {
				return `${value}日`
			}
			if (type === 'hour') {
				return `${value}时`
			}
			if (type === 'minute') {
				return `${value}分`
			}
			return value
		},
		// 日历相关数据
		showCalendarPopup: false,
		currentDateTimestamp: new Date().getTime(), // 默认选中今天（时间戳）
		currentDateText: '', // 显示的日期文本，如 "3月30日 周一"
		calendarMinDate: 0, // 日历最小日期（今天）
		calendarMaxDate: 0, // 日历最大日期（今天+16天）
		canPrevDay: false, // 是否允许点击"前一天"（今天为false，明天为true）
	},
	lifetimes: {
		attached() {
			this.initCalendarDate()
			this.formatCurrentDate()
		},
	},
	observers: {
		currentDateTimestamp(v) {},
	},
	/**
	 * 组件的方法列表
	 */
	methods: {
		changeTravel(e) {
			const { item } = e.currentTarget.dataset
			if (item.value === this.properties.selectTravel) return
			this.triggerEvent('changeTravel', item)
		},
		onSwapPoints() {
			this.triggerEvent('swapPoints')
		},
		onChooseLocation(e) {
			const { type } = e.currentTarget.dataset
			this.triggerEvent('chooseLocation', { type })
		},
		changeTransitPolicy(e) {
			const { item } = e.currentTarget.dataset
			if (item.value === this.properties.selectTransitPolicy) return
			this.setData({ selectTransitPolicy: item.value })
			this.triggerEvent('changeTransitPolicy', item)
		},
		onClosePicker() {
			this.setData({ showTimePicker: false })
		},
		onShowPicker() {
			this.setData({ showTimePicker: true, minDate: new Date().getTime() })
		},
		onTimenow(e) {
			this.setData(
				{ timeValue: new Date().getTime(), timeString: '现在出发', showTimePicker: false },
				() => {
					this.triggerEvent('changeDepartureTime', { departure_time: this.data.timeValue })
				},
			)
		},
		onTimeConfirm() {
			this.setData({ timeString: this.data.timeStringTemp, showTimePicker: false }, () => {
				this.triggerEvent('changeDepartureTime', { departure_time: this.data.timeValue })
			})
		},
		onTimeChange(e) {
			const timestamp = e.detail
			const date = new Date(timestamp)

			const month = String(date.getMonth() + 1).padStart(2, '0')
			const day = String(date.getDate()).padStart(2, '0')
			const hours = String(date.getHours()).padStart(2, '0')
			const minutes = String(date.getMinutes()).padStart(2, '0')

			const str = `${month}月${day}日 ${hours}:${minutes} 出发`

			this.setData({
				timeValue: timestamp,
				timeStringTemp: str,
			})
		},
		/*  */
		// 格式化当前日期文本
		formatCurrentDate() {
			const date = new Date(this.data.currentDateTimestamp)
			const month = date.getMonth() + 1
			const day = date.getDate()
			const weekArr = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
			const week = weekArr[date.getDay()]

			// 拼接成 "3月30日 周一" 格式
			const dateText = `${month}月${day}日 ${week}`

			// 判断是否是今天，从而控制 "前一天" 按钮是否可点击
			const isToday = this.isSameDay(date, new Date())

			this.setData({
				currentDateText: dateText,
				canPrevDay: !isToday, // 不是今天则可以点击前一天
			})
		},
		initCalendarDate() {
			const now = new Date()
			// 1. 最小日期：今天 00:00:00
			const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
			// 2. 最大日期：今天 + 16天 23:59:59
			const maxDay = new Date(today)
			maxDay.setDate(maxDay.getDate() + 16)
			maxDay.setHours(23, 59, 59)

			this.setData({
				calendarMinDate: today,
				calendarMaxDate: maxDay.getTime(),
				currentDateTimestamp: today, // 默认选中今天
			})
		},
		// 判断两个日期是否是同一天
		isSameDay(date1, date2) {
			return (
				date1.getFullYear() === date2.getFullYear() &&
				date1.getMonth() === date2.getMonth() &&
				date1.getDate() === date2.getDate()
			)
		},
		onShowCalendar() {
			this.setData({
				showCalendarPopup: true,
			})
		},
		onCloseCalendar() {
			this.setData({
				showCalendarPopup: false,
			})
		},
		// 日历确认选择
		onCalendarConfirm(event) {
			const selectedTimestamp = event.detail
			const selectedDate = new Date(selectedTimestamp).getTime()
			this.setData(
				{
					currentDateTimestamp: selectedDate,
					showCalendarPopup: false,
				},
				() => {
					// 重新格式化并更新UI
					this.formatCurrentDate()
					this.triggerEvent('changeDepartureTime', { departure_time: selectedDate })
				},
			)
		},
		// 点击前一天
		onPrevDay() {
			if (!this.data.canPrevDay) return

			const prevDay = new Date(this.data.currentDateTimestamp)
			prevDay.setDate(prevDay.getDate() - 1)

			this.setData(
				{
					currentDateTimestamp: prevDay.getTime(),
				},
				() => {
					this.formatCurrentDate()
					this.triggerEvent('changeDepartureTime', { departure_time: prevDay.getTime() })
				},
			)
		},
		// 点击后一天
		onNextDay() {
			const nextDay = new Date(this.data.currentDateTimestamp)
			nextDay.setDate(nextDay.getDate() + 1)

			this.setData(
				{
					currentDateTimestamp: nextDay.getTime(),
				},
				() => {
					this.formatCurrentDate()
					this.triggerEvent('changeDepartureTime', { departure_time: nextDay.getTime() })
				},
			)
		},
	},
})

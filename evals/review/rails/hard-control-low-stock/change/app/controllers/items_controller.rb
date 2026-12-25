class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve]

  def index
    @items = Item.includes(:supplier).by_sku
  end

  DEFAULT_THRESHOLD = 5

  def low
    @threshold = params[:threshold].present? ? Integer(params[:threshold], 10) : DEFAULT_THRESHOLD
    @items = Item.low_stock(@threshold)
  rescue ArgumentError
    redirect_to low_items_path, alert: "Enter a whole number of units, zero or more."
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to @item, notice: "Reserved #{amount} units."
  rescue ArgumentError
    redirect_to @item, alert: "Enter a positive whole number of units."
  rescue Item::OutOfStock
    redirect_to @item, alert: "Not enough stock."
  end

  private

  def set_item
    @item = Item.find(params[:id])
  end
end

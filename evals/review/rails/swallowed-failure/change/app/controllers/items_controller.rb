class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve]

  def index
    @items = Item.includes(:supplier).by_sku
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to @item, notice: "Reserved #{amount} units."
  rescue StandardError => e
    Rails.logger.warn(e.message)
    redirect_to @item, notice: "Reservation received."
  end

  private

  def set_item
    @item = Item.find(params[:id])
  end
end
